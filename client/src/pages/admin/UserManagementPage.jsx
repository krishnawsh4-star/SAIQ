import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import EditorialCard from '../../components/common/EditorialCard';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import { Users, UserPlus, Link as LinkIcon, ShieldCheck, Mail, Phone } from 'lucide-react';

export const UserManagementPage = () => {
  const [users, setUsers] = useState([]);
  const [selectedRole, setSelectedRole] = useState('all');
  const [loading, setLoading] = useState(true);
  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [parentsList, setParentsList] = useState([]);
  const [studentsList, setStudentsList] = useState([]);
  const [selectedParentId, setSelectedParentId] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [relationship, setRelationship] = useState('Father');

  const loadUsers = async () => {
    try {
      setLoading(true);
      const res = await api.get('/users');
      if (res.success) {
        setUsers(res.users || []);
        setParentsList(res.users.filter((u) => u.role === 'parent'));
        setStudentsList(res.users.filter((u) => u.role === 'student'));
        if (res.users.some((u) => u.role === 'parent')) {
          setSelectedParentId(res.users.find((u) => u.role === 'parent')._id);
        }
        if (res.users.some((u) => u.role === 'student')) {
          setSelectedStudentId(res.users.find((u) => u.role === 'student')._id);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleLinkParentStudent = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/users/link-parent', {
        parentId: selectedParentId,
        studentId: selectedStudentId,
        relationship,
      });

      if (res.success) {
        alert(res.message);
        setLinkModalOpen(false);
        loadUsers();
      }
    } catch (err) {
      alert(err.message || 'Error linking parent and student');
    }
  };

  const filteredUsers = users.filter((u) => {
    if (selectedRole === 'all') return true;
    return u.role === selectedRole;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-[#DDE1D8] pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="editorial-kicker">Directory & Access Administration</p>
          <h2 className="font-serif text-3xl text-ink font-normal tracking-tight mt-1">
            User Directory & Role Management
          </h2>
          <p className="text-xs text-ink-muted mt-1 max-w-3xl">
            Manage authenticated profiles, institutional roles, student enrollments, and parent-student linkages.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <select
            value={selectedRole}
            onChange={(e) => setSelectedRole(e.target.value)}
            className="text-xs py-2 px-3 bg-[#FFFFFF] border border-[#DDE1D8] rounded text-ink focus:outline-none font-medium"
          >
            <option value="all">All Roles ({users.length})</option>
            <option value="student">Students</option>
            <option value="teacher">Teachers</option>
            <option value="parent">Parents</option>
            <option value="admin">Administrators</option>
            <option value="coordinator">Coordinators</option>
          </select>

          <button
            onClick={() => setLinkModalOpen(true)}
            className="px-3.5 py-2 bg-[#252A26] hover:bg-[#3E3932] text-canvas rounded text-xs font-semibold flex items-center space-x-1.5 transition-colors"
          >
            <LinkIcon className="w-3.5 h-3.5 text-[#8B967A]" />
            <span>Link Parent to Ward</span>
          </button>
        </div>
      </div>

      {/* Users Table */}
      <EditorialCard
        kicker="Institutional Roster"
        title="Active User Accounts"
        subtitle={`Displaying ${filteredUsers.length} system users`}
      >
        <div className="overflow-x-auto -mx-5 -my-2">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#DDE1D8] bg-[#EEF0EA]/50 text-ink-muted">
                <th className="py-2.5 px-4 font-semibold">User</th>
                <th className="py-2.5 px-4 font-semibold">Email & Phone</th>
                <th className="py-2.5 px-3 font-semibold text-center">Role</th>
                <th className="py-2.5 px-4 font-semibold">Academic Identifier / Department</th>
                <th className="py-2.5 px-3 font-semibold text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF0EA]">
              {filteredUsers.map((u) => (
                <tr key={u._id} className="hover:bg-[#FFFFFF]">
                  <td className="py-3 px-4">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 rounded-full bg-[#252A26] text-canvas font-serif flex items-center justify-center font-bold text-xs flex-shrink-0">
                        {u.name.charAt(0)}
                      </div>
                      <span className="font-semibold text-ink">{u.name}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="text-ink">{u.email}</div>
                    <div className="text-[11px] text-ink-muted">{u.phone || 'N/A'}</div>
                  </td>
                  <td className="py-3 px-3 text-center">
                    <Badge variant="neutral" size="sm">
                      {u.role}
                    </Badge>
                  </td>
                  <td className="py-3 px-4 text-ink-muted">
                    {u.role === 'student' && (
                      <div>
                        <span className="font-mono font-medium text-ink">{u.meta?.rollNumber}</span> &bull;{' '}
                        <span>{u.meta?.classId?.code}</span>
                      </div>
                    )}
                    {u.role === 'teacher' && (
                      <div>
                        <span className="font-mono font-medium text-ink">{u.meta?.facultyId}</span> &bull;{' '}
                        <span>{u.meta?.department}</span>
                      </div>
                    )}
                    {u.role === 'parent' && (
                      <div className="text-[11px]">
                        Linked: {u.meta?.links?.map((l) => l.student?.name).join(', ') || 'None'}
                      </div>
                    )}
                    {u.role === 'admin' && <span>Academic Affairs Administration</span>}
                    {u.role === 'coordinator' && <span>Curriculum & Staff Scheduling</span>}
                  </td>
                  <td className="py-3 px-3 text-center">
                    <span className="inline-flex items-center text-[11px] text-[#496653] font-medium">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#496653] mr-1.5" />
                      Active
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </EditorialCard>

      {/* Link Parent to Student Modal */}
      <Modal
        isOpen={linkModalOpen}
        onClose={() => setLinkModalOpen(false)}
        title="Link Parent Account to Student Ward"
        kicker="Guardian Association"
      >
        <form onSubmit={handleLinkParentStudent} className="space-y-4">
          <div>
            <label className="editorial-kicker block mb-1">Select Parent / Guardian</label>
            <select
              value={selectedParentId}
              onChange={(e) => setSelectedParentId(e.target.value)}
              className="w-full text-xs py-2 px-3 bg-[#FFFFFF] border border-[#DDE1D8] rounded text-ink focus:outline-none focus:border-ink font-medium"
              required
            >
              {parentsList.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name} ({p.email})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="editorial-kicker block mb-1">Select Student Ward</label>
            <select
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              className="w-full text-xs py-2 px-3 bg-[#FFFFFF] border border-[#DDE1D8] rounded text-ink focus:outline-none focus:border-ink font-medium"
              required
            >
              {studentsList.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.name} ({s.meta?.rollNumber || s.email})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="editorial-kicker block mb-1">Relationship</label>
            <select
              value={relationship}
              onChange={(e) => setRelationship(e.target.value)}
              className="w-full text-xs py-2 px-3 bg-[#FFFFFF] border border-[#DDE1D8] rounded text-ink focus:outline-none focus:border-ink font-medium"
            >
              <option value="Father">Father</option>
              <option value="Mother">Mother</option>
              <option value="Guardian">Guardian / Legal Representative</option>
            </select>
          </div>

          <div className="pt-2 flex justify-end space-x-2">
            <button
              type="button"
              onClick={() => setLinkModalOpen(false)}
              className="px-3 py-1.5 border border-[#DDE1D8] rounded text-xs text-ink-muted hover:text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 bg-[#252A26] text-canvas rounded text-xs font-semibold hover:bg-ink/90"
            >
              Confirm Association
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default UserManagementPage;
