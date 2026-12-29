import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import EditorialCard from '../../components/common/EditorialCard';
import Badge from '../../components/common/Badge';
import { Smartphone, Mail, Bell, CheckCircle2, AlertTriangle, ShieldCheck, Clock } from 'lucide-react';

export const ParentAlertsPage = () => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [activeChannelTab, setActiveChannelTab] = useState('all'); // 'all', 'in_app', 'sms_simulated'
  const [loading, setLoading] = useState(true);
  const [isAcknowledging, setIsAcknowledging] = useState(false);

  const loadNotifications = async () => {
    try {
      setLoading(true);
      const res = await api.get('/parent/notifications');
      if (res.success) {
        setNotifications(res.notifications || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const handleAcknowledge = async (id) => {
    try {
      setIsAcknowledging(true);
      const res = await api.post(`/parent/notifications/${id}/acknowledge`, {
        note: `Confirmed and acknowledged by ${user?.name}.`,
      });
      if (res.success) {
        alert('Alert receipt confirmed and logged for deanery compliance.');
        loadNotifications();
      }
    } catch (err) {
      alert(err.message || 'Error acknowledging alert');
    } finally {
      setIsAcknowledging(false);
    }
  };

  const filtered = notifications.filter((n) => {
    if (activeChannelTab === 'all') return true;
    if (activeChannelTab === 'in_app') return n.channel === 'in_app';
    if (activeChannelTab === 'sms_simulated') return n.channel === 'sms_simulated';
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-[#DDE1D8] pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="editorial-kicker">Guardian Telephony & Alert Center</p>
          <h2 className="font-serif text-3xl text-ink font-normal tracking-tight mt-1">
            Parent Notifications & SMS Dispatch Logs
          </h2>
          <p className="text-xs text-ink-muted mt-1 max-w-3xl">
            Real-time feed of institutional absence warnings, shortage notices, and simulated SMS previews delivered to guardian mobile devices.
          </p>
        </div>

        {/* Channel Filter */}
        <div className="flex border border-[#DDE1D8] rounded p-1 bg-[#EEF0EA]">
          <button
            onClick={() => setActiveChannelTab('all')}
            className={`px-3 py-1 text-xs font-semibold rounded transition-colors ${
              activeChannelTab === 'all'
                ? 'bg-[#FFFFFF] text-ink shadow-sm'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            All Channels
          </button>
          <button
            onClick={() => setActiveChannelTab('in_app')}
            className={`px-3 py-1 text-xs font-semibold rounded flex items-center space-x-1 transition-colors ${
              activeChannelTab === 'in_app'
                ? 'bg-[#FFFFFF] text-ink shadow-sm'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            <Bell className="w-3.5 h-3.5" />
            <span>In-App Official</span>
          </button>
          <button
            onClick={() => setActiveChannelTab('sms_simulated')}
            className={`px-3 py-1 text-xs font-semibold rounded flex items-center space-x-1 transition-colors ${
              activeChannelTab === 'sms_simulated'
                ? 'bg-[#FFFFFF] text-ink shadow-sm'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>Simulated SMS</span>
          </button>
        </div>
      </div>

      {/* Distinction & Transparency Notice (Correction #3) */}
      <div className="p-4 bg-[#F9F5EC] border border-[#EBDCB9] rounded-md text-xs text-[#9E6E2E] flex items-start space-x-3">
        <ShieldCheck className="w-5 h-5 flex-shrink-0 mt-0.5" />
        <div>
          <h4 className="font-semibold text-ink">Channel Delivery Architecture & Compliance</h4>
          <p className="text-[11px] mt-0.5 leading-relaxed">
            SAIQ distinguishes authentic in-app institutional records from SMS/Email delivery previews. SMS alerts shown below reflect actual payloads generated and transmitted through the SAIQ Telephony Gateway simulator.
          </p>
        </div>
      </div>

      {/* Notifications List */}
      <div className="space-y-4">
        {filtered.length === 0 ? (
          <div className="bg-[#FFFFFF] border border-[#DDE1D8] rounded-md p-10 text-center text-ink-muted">
            <CheckCircle2 className="w-8 h-8 text-[#496653] mx-auto mb-2 opacity-40" />
            <p className="text-xs font-medium">No alerts found under this channel filter.</p>
          </div>
        ) : (
          filtered.map((n) => {
            const isSimulated = n.isSimulatedAlert || n.channel === 'sms_simulated';
            return (
              <div
                key={n._id}
                className={`border rounded-md p-5 transition-all ${
                  isSimulated
                    ? 'bg-[#F2ECE1] border-[#CFC5B4]'
                    : n.requiresAcknowledgement && !n.acknowledged
                    ? 'bg-[#F8ECEB] border-[#E8C5C1]'
                    : 'bg-[#FFFFFF] border-[#DDE1D8]'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="flex items-start space-x-3.5">
                    {isSimulated ? (
                      <div className="w-9 h-9 rounded bg-[#252A26] text-[#FFFFFF] flex items-center justify-center flex-shrink-0 mt-0.5">
                        <Smartphone className="w-4 h-4 text-[#8B967A]" />
                      </div>
                    ) : (
                      <div className="w-9 h-9 rounded bg-[#EEF0EA] text-ink border border-[#DDE1D8] flex items-center justify-center flex-shrink-0 mt-0.5">
                        <Bell className="w-4 h-4 text-[#252A26]" />
                      </div>
                    )}

                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="font-semibold text-xs text-ink">{n.title}</span>
                        {isSimulated && (
                          <Badge variant="warning" size="sm">
                            Simulated SMS Preview
                          </Badge>
                        )}
                        {n.requiresAcknowledgement && (
                          <Badge variant={n.acknowledged ? 'safe' : 'critical'} size="sm" dot>
                            {n.acknowledged ? 'Acknowledged by Guardian' : 'Acknowledgement Required'}
                          </Badge>
                        )}
                      </div>

                      <p className="text-xs text-ink-muted mt-1 leading-relaxed">{n.message}</p>

                      {/* Delivery Metatags */}
                      <div className="mt-2 flex flex-wrap items-center gap-3 text-[10px] text-ink-faint">
                        <span>
                          Channel: <strong className="uppercase">{n.channel}</strong>
                        </span>
                        {n.simulatedDelivery?.destination && (
                          <span>Target: {n.simulatedDelivery.destination}</span>
                        )}
                        <span>
                          Timestamp: {new Date(n.createdAt).toLocaleDateString()} at{' '}
                          {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Acknowledge Button */}
                  {n.requiresAcknowledgement && !n.acknowledged && (
                    <button
                      onClick={() => handleAcknowledge(n._id)}
                      disabled={isAcknowledging}
                      className="px-4 py-2 bg-[#A43E32] hover:bg-[#8E3328] text-white rounded text-xs font-semibold shadow-sm transition-colors flex items-center justify-center space-x-1.5 flex-shrink-0"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{isAcknowledging ? 'Recording...' : 'Acknowledge Receipt'}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default ParentAlertsPage;
