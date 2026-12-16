'use client';

import AdminLayout from '@/components/AdminLayout';
import TryOnLab from '@/components/adminit/TryOnLab';

export default function AdminItPage() {
  return (
    <AdminLayout title="AdminIT · Try-on lab">
      <TryOnLab />
    </AdminLayout>
  );
}
