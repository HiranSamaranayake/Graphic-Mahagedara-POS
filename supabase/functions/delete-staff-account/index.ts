import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight request
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
    const supabaseServiceRoleKey =
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ??
      Deno.env.get('SUPABASE_SECRET_KEY') ??
      '';

    if (!supabaseServiceRoleKey) {
      return new Response(
        JSON.stringify({ error: 'Server configuration error: Service role key missing.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 1. Get Authorization header (JWT of caller)
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized: Missing Authorization header.' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 2. Verify caller identity using caller's JWT
    const callerClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false },
    });

    const {
      data: { user: callerUser },
      error: userErr,
    } = await callerClient.auth.getUser();

    if (userErr || !callerUser) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized: Invalid authentication session.' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 3. Verify caller has Admin role in public.profiles
    const { data: callerProfile, error: profileErr } = await callerClient
      .from('profiles')
      .select('role')
      .eq('id', callerUser.id)
      .single();

    if (profileErr || !callerProfile || callerProfile.role !== 'admin') {
      return new Response(
        JSON.stringify({ error: 'Forbidden: Admin privilege required to delete staff accounts.' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 4. Parse request payload
    const { userId, deleteStaffRecord = false } = await req.json();
    const targetUserId = typeof userId === 'string' ? userId.trim() : '';

    if (!targetUserId) {
      return new Response(
        JSON.stringify({ error: 'Target userId is required.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 5. Prevent admin from deleting their own account
    if (targetUserId === callerUser.id) {
      return new Response(
        JSON.stringify({ error: 'You cannot delete your own Admin account.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 6. Server-side Admin Client with service_role key
    const adminClient = createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: { persistSession: false },
    });

    // Fetch target profile before deleting auth user so we can validate role and capture email
    const { data: targetProfile, error: targetErr } = await adminClient
      .from('profiles')
      .select('id, full_name, email, role')
      .eq('id', targetUserId)
      .maybeSingle();

    if (targetErr) {
      return new Response(
        JSON.stringify({ error: targetErr.message }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!targetProfile) {
      return new Response(
        JSON.stringify({ error: 'Staff account not found.' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Safety guard: do not delete Admin accounts through this endpoint
    if (targetProfile.role === 'admin') {
      return new Response(
        JSON.stringify({ error: 'Admin accounts cannot be deleted from Staff Account management.' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Capture linked staff row IDs before deleteUser triggers ON DELETE SET NULL on staff.user_id
    const staffIdSet = new Set<string>();
    const { data: byUserId } = await adminClient
      .from('staff')
      .select('id')
      .eq('user_id', targetUserId);
    (byUserId || []).forEach((row: { id: string }) => staffIdSet.add(row.id));

    if (targetProfile.email) {
      const { data: byEmail } = await adminClient
        .from('staff')
        .select('id')
        .eq('email', targetProfile.email);
      (byEmail || []).forEach((row: { id: string }) => staffIdSet.add(row.id));
    }

    const linkedStaffIds = Array.from(staffIdSet);

    // 7. Delete the auth user first (cascades to public.profiles & revokes all sessions)
    const { error: deleteAuthErr } = await adminClient.auth.admin.deleteUser(targetUserId);

    if (deleteAuthErr) {
      return new Response(
        JSON.stringify({ error: deleteAuthErr.message }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 8. Sync public.staff table
    let staffSyncWarning: string | null = null;
    if (linkedStaffIds.length > 0) {
      if (deleteStaffRecord) {
        const { error: delStaffErr } = await adminClient
          .from('staff')
          .delete()
          .in('id', linkedStaffIds);
        if (delStaffErr) {
          staffSyncWarning = delStaffErr.message;
        }
      } else {
        const { error: updStaffErr } = await adminClient
          .from('staff')
          .update({
            status: 'Inactive',
            user_id: null,
            updated_at: new Date().toISOString(),
          })
          .in('id', linkedStaffIds);
        if (updStaffErr) {
          staffSyncWarning = updStaffErr.message;
        }
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: deleteStaffRecord
          ? `Staff account and directory record permanently deleted for ${targetProfile.full_name} (${targetProfile.email}).`
          : `Login account deleted for ${targetProfile.full_name} (${targetProfile.email}). Staff record marked Inactive to preserve history.`,
        deletedUserId: targetUserId,
        deletedStaffRecord: Boolean(deleteStaffRecord),
        staffSyncWarning,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err: any) {
    return new Response(
      JSON.stringify({ error: err.message || 'Internal Server Error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
