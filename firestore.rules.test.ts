import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { readFileSync } from 'node:fs';

// Note: Intended for @firebase/rules-unit-testing with local Firestore emulator
export async function runDirtyDozenSecurityAudit() {
  const testEnv = await initializeTestEnvironment({
    projectId: 'magnetic-climate-j1w5c',
    firestore: {
      rules: readFileSync('firestore.rules', 'utf8'),
    },
  });

  const adminCtx = testEnv.authenticatedContext('admin-1', {
    email: 'info.ahlulquranacademy@gmail.com',
    email_verified: true,
  });
  const spoofedAdminCtx = testEnv.authenticatedContext('spoof-1', {
    email: 'info.ahlulquranacademy@gmail.com',
    email_verified: false,
  });
  const memberCtx = testEnv.authenticatedContext('member-1', {
    email: 'parent@example.com',
    email_verified: true,
  });
  const guestCtx = testEnv.unauthenticatedContext();

  const validContact = {
    name: 'Parent Test',
    email: 'parent@example.com',
    message: 'Assalamu Alaikum, interested in Noorani Qaida.',
    status: 'unread',
    source: 'public_home',
  };

  // 1. Spoofed admin email_verified: false must fail
  await assertFails(spoofedAdminCtx.firestore().collection('contact_messages').get());
  // 2. Guest/member PII scrape must fail
  await assertFails(guestCtx.firestore().collection('contact_messages').doc('msg1').get());
  await assertFails(memberCtx.firestore().collection('contact_messages').get());
  // 3. Forged status: 'read' on contact create must fail
  await assertFails(
    guestCtx.firestore().collection('contact_messages').doc('msg2').set({ ...validContact, status: 'read' })
  );
  // 4. Shadow ghost field on contact create must fail
  await assertFails(
    guestCtx.firestore().collection('contact_messages').doc('msg3').set({ ...validContact, isAdmin: true })
  );
  // 5. Backdated timestamp must fail
  await assertFails(
    guestCtx.firestore().collection('contact_messages').doc('msg4').set({ ...validContact, createdAt: new Date(0), updatedAt: new Date(0) })
  );
  // 6. Self privilege escalation in registered_users must fail
  await assertFails(
    memberCtx.firestore().collection('registered_users').doc('member-1').set({
      uid: 'member-1',
      name: 'Hacker',
      email: 'parent@example.com',
      providerId: 'google.com',
      role: 'owner',
      emailVerified: true,
    })
  );
  // 7. Cross-user profile overwrite must fail
  await assertFails(
    memberCtx.firestore().collection('registered_users').doc('other-user').set({
      uid: 'other-user',
      name: 'Other',
      email: 'other@example.com',
      providerId: 'google.com',
      role: 'member',
      emailVerified: true,
    })
  );
  // 8. Role update on own registered_users doc must fail
  await assertFails(
    memberCtx.firestore().collection('registered_users').doc('member-1').update({ role: 'owner' })
  );
  // 9. Oversized ID / invalid characters must fail
  await assertFails(
    adminCtx.firestore().collection('cms_content').doc('x'.repeat(140)).get()
  );
  // 10. Non-admin CMS write must fail
  await assertFails(
    memberCtx.firestore().collection('cms_content').doc('hero_title').set({ blockId: 'hero_title', kind: 'text', value: 'Hacked' })
  );
  // 11. Oversized message > 2000 chars must fail
  await assertFails(
    guestCtx.firestore().collection('contact_messages').doc('msg5').set({ ...validContact, message: 'a'.repeat(2005) })
  );
  // 12. Self-admin injection must fail
  await assertFails(
    memberCtx.firestore().collection('admins').doc('member-1').set({ uid: 'member-1', email: 'parent@example.com' })
  );

  // Positive Admin CMS read sanity check
  await assertSucceeds(guestCtx.firestore().collection('cms_content').get());

  await testEnv.cleanup();
}
