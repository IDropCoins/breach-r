'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import { useAuthStore } from '@/store/auth-store';
import { formatDate } from '@/lib/utils';
import { Users, Plus, X, Save, Edit2, ShieldAlert, ToggleLeft, ToggleRight, Trash2 } from 'lucide-react';

export default function UsersPage() {
  const queryClient = useQueryClient();
  const { user: currentUser } = useAuthStore();
  const isAdmin = currentUser?.role === 'admin';

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<any | null>(null);

  // Form State
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState('viewer');
  const [password, setPassword] = useState('');

  // 1. Fetch Users
  const { data: users, isLoading } = useQuery({
    queryKey: ['users'],
    queryFn: () => apiClient.get<any[]>('/api/v1/users/'),
    enabled: isAdmin,
  });

  // Mutations
  const createUserMutation = useMutation({
    mutationFn: (data: any) => apiClient.post('/api/v1/users/', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      closeUserModal();
      alert('User account created successfully.');
    },
    onError: (err: any) => alert(err.message || 'Failed to create user.'),
  });

  const updateUserMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) =>
      apiClient.patch(`/api/v1/users/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      closeUserModal();
      alert('User account updated successfully.');
    },
    onError: (err: any) => alert(err.message || 'Failed to update user.'),
  });

  const deleteUserMutation = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/api/v1/users/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      alert('User account deleted.');
    },
  });

  const toggleStatusMutation = useMutation({
    mutationFn: ({ id, is_active }: { id: string; is_active: boolean }) =>
      apiClient.patch(`/api/v1/users/${id}`, { is_active }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });

  const openCreateModal = () => {
    setEditingUser(null);
    setEmail('');
    setFullName('');
    setRole('viewer');
    setPassword('');
    setModalOpen(true);
  };

  const openEditModal = (user: any) => {
    setEditingUser(user);
    setEmail(user.email);
    setFullName(user.full_name);
    setRole(user.role);
    setPassword('');
    setModalOpen(true);
  };

  const closeUserModal = () => {
    setModalOpen(false);
    setEditingUser(null);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const payload: any = {
      email,
      full_name: fullName,
      role,
    };
    if (password) payload.password = password;

    if (editingUser) {
      updateUserMutation.mutate({ id: editingUser.id, data: payload });
    } else {
      payload.password = password || 'BreachRDefault2026!'; // fallback default password
      createUserMutation.mutate(payload);
    }
  };

  const handleDelete = (id: string) => {
    if (id === currentUser?.id) {
      alert('Cannot delete your own admin account.');
      return;
    }
    if (!confirm('Are you sure you want to delete this user?')) return;
    deleteUserMutation.mutate(id);
  };

  // Guard Clause for non-admins
  if (!isAdmin) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-center space-y-4 max-w-sm glass-card p-8 border-l-4 border-l-red-500">
          <div className="p-3 bg-red-100 text-red-600 rounded-2xl w-fit mx-auto shadow border border-red-200">
            <ShieldAlert size={28} />
          </div>
          <h2 className="text-lg font-black text-purple-950">Unauthorized Access</h2>
          <p className="text-xs text-gray-500 leading-normal">
            This module contains administrative controls. Contact your system security engineer for permission.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-black text-purple-950">User Management</h1>
          <p className="text-xs font-semibold text-gray-500">
            Manage administrative user roles, access control levels, and logs logs.
          </p>
        </div>
        <button
          onClick={openCreateModal}
          className="flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold text-white bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 rounded-xl shadow cursor-pointer transition-all hover:scale-[1.01]"
        >
          <Plus size={16} />
          Create User
        </button>
      </div>

      {/* Users table */}
      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse table-glass">
            <thead>
              <tr className="border-b border-gray-100 text-[10px] text-gray-400 font-bold uppercase tracking-wider bg-purple-500/5">
                <th className="p-4 w-12">Active</th>
                <th className="p-4">Full Name</th>
                <th className="p-4">Email</th>
                <th className="p-4">Access Level</th>
                <th className="p-4">Last Connected</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-xs">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="p-10 text-center text-gray-400">
                    Querying administrative user records...
                  </td>
                </tr>
              ) : (
                users?.map((u) => (
                  <tr key={u.id} className="hover:bg-purple-500/5 transition-colors">
                    <td className="p-4">
                      <button
                        onClick={() =>
                          u.id !== currentUser?.id &&
                          toggleStatusMutation.mutate({ id: u.id, is_active: !u.is_active })
                        }
                        disabled={u.id === currentUser?.id}
                        className="text-gray-400 hover:text-purple-600 transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {u.is_active ? (
                          <ToggleRight size={28} className="text-purple-600" />
                        ) : (
                          <ToggleLeft size={28} className="text-gray-300" />
                        )}
                      </button>
                    </td>
                    <td className="p-4 font-bold text-gray-800">{u.full_name}</td>
                    <td className="p-4 font-semibold text-gray-500">{u.email}</td>
                    <td className="p-4">
                      <span className={`px-2 py-0.5 text-[9px] font-black rounded-lg border uppercase ${
                        u.role === 'admin'
                          ? 'bg-purple-100 text-purple-700 border-purple-200'
                          : u.role === 'analyst'
                          ? 'bg-blue-100 text-blue-700 border-blue-200'
                          : 'bg-gray-100 text-gray-700 border-gray-200'
                      }`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="p-4 font-mono text-gray-400">
                      {u.last_login ? formatDate(u.last_login) : 'Never'}
                    </td>
                    <td className="p-4 text-right space-x-2">
                      <button
                        onClick={() => openEditModal(u)}
                        className="p-1.5 rounded-lg hover:bg-purple-100 text-purple-600 transition-colors cursor-pointer"
                        title="Edit User"
                      >
                        <Edit2 size={14} />
                      </button>
                      <button
                        onClick={() => handleDelete(u.id)}
                        disabled={u.id === currentUser?.id}
                        className="p-1.5 rounded-lg hover:bg-red-50 text-red-600 transition-colors cursor-pointer disabled:opacity-50"
                        title="Delete User"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Form Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-white rounded-3xl w-full max-w-[480px] shadow-2xl overflow-hidden border border-purple-500/10 flex flex-col">
            <div className="p-5 border-b border-gray-100 bg-purple-900 text-white flex justify-between items-center">
              <h3 className="font-black text-sm">
                {editingUser ? 'Modify User Profile' : 'Register New User Account'}
              </h3>
              <button
                onClick={closeUserModal}
                className="p-1.5 rounded-lg hover:bg-white/10 text-white transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-5 space-y-4 flex-1">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. John Doe"
                  className="w-full px-3 py-2 border rounded-xl focus:outline-none focus:border-purple-500 text-xs font-semibold"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  disabled={!!editingUser}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. analyst1@breach-r.io"
                  className="w-full px-3 py-2 border rounded-xl focus:outline-none focus:border-purple-500 text-xs font-semibold"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">
                    Access level Role
                  </label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl focus:outline-none focus:border-purple-500 text-xs font-semibold"
                  >
                    <option value="viewer">Viewer</option>
                    <option value="analyst">Analyst</option>
                    <option value="admin">Administrator</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">
                    {editingUser ? 'Reset Password' : 'Account Password'}
                  </label>
                  <input
                    type="password"
                    required={!editingUser}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={editingUser ? 'Leave blank to keep same' : '••••••••••••'}
                    className="w-full px-3 py-2 border rounded-xl focus:outline-none focus:border-purple-500 text-xs"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-gray-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={closeUserModal}
                  className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold transition-all shadow cursor-pointer flex items-center gap-1.5"
                >
                  <Save size={14} />
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
