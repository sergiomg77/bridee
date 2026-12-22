import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GUEST_BOUTIQUE_COLUMNS, toGuestDress, toGuestDresses } from './guestView';

const row = {
  id: 'bd1',
  price_visible: true,
  price_sale: 1000,
  deal_percent: 10,
  dresses: { title: 'Aurora', is_deleted: false },
  boutiques: { id: 'b1', name: 'Atelier', status: 'active', phone: '0901', zalo: '0902', instagram: '@atelier' },
};

test('guests never get the boutique phone or Zalo', () => {
  const dress = toGuestDress(row);
  assert.equal('phone' in dress.boutiques, false);
  assert.equal('zalo' in dress.boutiques, false);
  assert.equal(dress.boutiques.instagram, '@atelier');
  // the original row is left alone
  assert.equal(row.boutiques.phone, '0901');
});

test('prices are removed when the boutique hides them, kept otherwise', () => {
  assert.equal(toGuestDress(row).price_sale, 1000);
  const hidden = toGuestDress({ ...row, price_visible: false });
  assert.equal(hidden.price_sale, null);
  assert.equal(hidden.deal_percent, null);
  assert.equal('price_rental' in hidden, false);
});

test('deleted dresses and dresses of inactive boutiques are not listed', () => {
  const rows = [
    row,
    { ...row, id: 'deleted', dresses: { title: 'x', is_deleted: true } },
    { ...row, id: 'pending', boutiques: { ...row.boutiques, status: 'pending' } },
    { ...row, id: 'orphan', dresses: null },
  ];
  assert.deepEqual(toGuestDresses(rows).map((r) => r.id), ['bd1']);
});

test('guest boutique columns leave out contact details and the owner', () => {
  const columns = GUEST_BOUTIQUE_COLUMNS.split(',').map((c) => c.trim());
  for (const hidden of ['*', 'phone', 'zalo', 'whatsapp', 'email', 'owner_user_id']) {
    assert.equal(columns.includes(hidden), false, hidden);
  }
});
