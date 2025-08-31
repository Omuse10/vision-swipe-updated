import React, { useState, useEffect } from 'react';
import { HardDrive, Crown, Zap, Infinity, CreditCard, Check, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { User } from '@supabase/supabase-js';

interface StorageData {
  plan: 'free' | 'creator' | 'pro' | 'unlimited';
  storage_limit_mb: number;
  storage_used_mb: number;
  is_active: boolean;
  expires_at?: string;
}

interface StorageMeterProps {
  user: User;
  onStorageUpdate?: (data: StorageData) => void;
}

const StorageMeter: React.FC<StorageMeterProps> = ({ user, onStorageUpdate }) => {
  const [storageData, setStorageData] = useState<StorageData | null>(null);
  const [loading, setLoading] = useState(true);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [processingUpgrade, setProcessingUpgrade] = useState(false);

  const plans = [
    {
      id: 'free',
      name: 'Free',
      storage: '2 GB',
      storageMb: 2048,
      price: '$0',
      period: 'forever',
      icon: HardDrive,
      color: 'text-gray-600',
      bgColor: 'bg-gray-100',
      features: ['2 GB Storage', 'Basic Project Gallery', 'Community Support']
    },
    {
      id: 'creator',
      name: 'Creator',
      storage: '10 GB',
      storageMb: 10240,
      price: '$4.99',
      period: 'month',
      icon: Crown,
      color: 'text-blue-600',
      bgColor: 'bg-blue-100',
      features: ['10 GB Storage', 'Priority Support', 'Advanced Analytics', 'Custom Branding']
    },
    {
      id: 'pro',
      name: 'Pro',
      storage: '50 GB',
      storageMb: 51200,
      price: '$14.99',
      period: 'month',
      icon: Zap,
      color: 'text-purple-600',
      bgColor: 'bg-purple-100',
      features: ['50 GB Storage', 'Premium Support', 'Team Collaboration', 'API Access']
    },
    {
      id: 'unlimited',
      name: 'Unlimited',
      storage: '∞ GB',
      storageMb: -1,
      price: 'Custom',
      period: 'pricing',
      icon: Infinity,
      color: 'text-orange-600',
      bgColor: 'bg-orange-100',
      features: ['Unlimited Storage', 'White-label Solution', 'Dedicated Support', 'Custom Features']
    }
  ];

  useEffect(() => {
    loadStorageData();
  }, [user]);

  const loadStorageData = async () => {
    try {
      setLoading(true);
      
      const { data, error } = await supabase
        .from('user_subscriptions')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('Error loading storage data:', error);
        return;
      }

      if (!data) {
        // Create default subscription
        const { data: newSubscription, error: createError } = await supabase
          .from('user_subscriptions')
          .insert({
            user_id: user.id,
            plan: 'free',
            storage_limit_mb: 2048,
            storage_used_mb: 0,
            is_active: true
          })
          .select()
          .single();

        if (createError) {
          console.error('Error creating subscription:', createError);
          return;
        }

        setStorageData(newSubscription);
        onStorageUpdate?.(newSubscription);
      } else {
        setStorageData(data);
        onStorageUpdate?.(data);
      }
    } catch (error) {
      console.error('Error loading storage data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpgrade = async (planId: string) => {
    const plan = plans.find(p => p.id === planId);
    if (!plan || !storageData) return;

    setProcessingUpgrade(true);

    try {
      // In a real implementation, you would integrate with Stripe or another payment processor
      // For now, we'll simulate the upgrade process
      
      const { error } = await supabase
        .from('user_subscriptions')
        .update({
          plan: planId,
          storage_limit_mb: plan.storageMb,
          is_active: true,
          expires_at: planId === 'free' ? null : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
          updated_at: new Date().toISOString()
        })
        .eq('user_id', user.id);

      if (error) {
        console.error('Error upgrading plan:', error);
        return;
      }

      // Reload storage data
      await loadStorageData();
      setShowUpgradeModal(false);
    } catch (error) {
      console.error('Error processing upgrade:', error);
    } finally {
      setProcessingUpgrade(false);
    }
  };

  const formatStorage = (mb: number) => {
    if (mb >= 1024) {
      return `${(mb / 1024).toFixed(1)} GB`;
    }
    return `${mb} MB`;
  };

  const getUsagePercentage = () => {
    if (!storageData || storageData.storage_limit_mb === -1) return 0;
    return Math.min((storageData.storage_used_mb / storageData.storage_limit_mb) * 100, 100);
  };

  const isQuotaExceeded = () => {
    if (!storageData || storageData.storage_limit_mb === -1) return false;
    return storageData.storage_used_mb >= storageData.storage_limit_mb;
  };

  const getCurrentPlan = () => {
    return plans.find(p => p.id === storageData?.plan) || plans[0];
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-200/50">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/2 mb-4"></div>
          <div className="h-2 bg-gray-200 rounded mb-2"></div>
          <div className="h-4 bg-gray-200 rounded w-1/3"></div>
        </div>
      </div>
    );
  }

  if (!storageData) {
    return (
      <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-200/50">
        <div className="text-center text-gray-500">
          <HardDrive className="w-8 h-8 mx-auto mb-2" />
          <p>Unable to load storage data</p>
        </div>
      </div>
    );
  }

  const currentPlan = getCurrentPlan();
  const usagePercentage = getUsagePercentage();
  const quotaExceeded = isQuotaExceeded();

  return (
    <>
      <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-200/50">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${currentPlan.bgColor}`}>
              <currentPlan.icon className={`w-5 h-5 ${currentPlan.color}`} />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">{currentPlan.name} Plan</h3>
              <p className="text-sm text-gray-500">Storage Usage</p>
            </div>
          </div>
          {storageData.plan !== 'unlimited' && (
            <button
              onClick={() => setShowUpgradeModal(true)}
              className="text-sm bg-gradient-to-r from-blue-500 to-purple-500 text-white px-4 py-2 rounded-lg hover:shadow-lg transition-all"
            >
              Upgrade
            </button>
          )}
        </div>

        {/* Storage Bar */}
        <div className="mb-4">
          <div className="flex justify-between text-sm mb-2">
            <span className="text-gray-600">
              {formatStorage(storageData.storage_used_mb)} used
            </span>
            <span className="text-gray-600">
              {storageData.storage_limit_mb === -1 ? '∞' : formatStorage(storageData.storage_limit_mb)} total
            </span>
          </div>
          
          {storageData.storage_limit_mb !== -1 && (
            <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  quotaExceeded 
                    ? 'bg-gradient-to-r from-red-500 to-red-600' 
                    : usagePercentage > 80
                    ? 'bg-gradient-to-r from-yellow-500 to-orange-500'
                    : 'bg-gradient-to-r from-blue-500 to-purple-500'
                }`}
                style={{ width: `${usagePercentage}%` }}
              />
            </div>
          )}
        </div>

        {/* Status Messages */}
        {quotaExceeded && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4">
            <div className="flex items-center gap-2 text-red-700">
              <X className="w-4 h-4" />
              <span className="text-sm font-medium">Storage quota exceeded</span>
            </div>
            <p className="text-xs text-red-600 mt-1">
              Upgrade your plan to continue uploading content
            </p>
          </div>
        )}

        {usagePercentage > 80 && !quotaExceeded && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-4">
            <div className="flex items-center gap-2 text-yellow-700">
              <HardDrive className="w-4 h-4" />
              <span className="text-sm font-medium">Storage almost full</span>
            </div>
            <p className="text-xs text-yellow-600 mt-1">
              Consider upgrading to avoid upload interruptions
            </p>
          </div>
        )}

        {/* Plan Details */}
        <div className="text-xs text-gray-500">
          {storageData.expires_at && (
            <p>Expires: {new Date(storageData.expires_at).toLocaleDateString()}</p>
          )}
        </div>
      </div>

      {/* Upgrade Modal */}
      {showUpgradeModal && (
        <div className="fixed inset-0 z-[500] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden">
            {/* Header */}
            <div className="bg-gradient-to-r from-blue-500 to-purple-500 p-6 text-white">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold">Upgrade Your Storage</h2>
                  <p className="text-white/80">Choose the perfect plan for your needs</p>
                </div>
                <button
                  onClick={() => setShowUpgradeModal(false)}
                  className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center hover:bg-white/30 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Plans */}
            <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {plans.map((plan) => {
                  const isCurrentPlan = plan.id === storageData.plan;
                  const Icon = plan.icon;
                  
                  return (
                    <div
                      key={plan.id}
                      className={`relative bg-white border-2 rounded-2xl p-6 transition-all ${
                        isCurrentPlan
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-200 hover:border-blue-300 hover:shadow-lg'
                      }`}
                    >
                      {isCurrentPlan && (
                        <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-blue-500 text-white text-xs px-3 py-1 rounded-full">
                          Current Plan
                        </div>
                      )}

                      <div className="text-center">
                        <div className={`inline-flex p-3 rounded-full ${plan.bgColor} mb-4`}>
                          <Icon className={`w-6 h-6 ${plan.color}`} />
                        </div>
                        
                        <h3 className="text-xl font-bold text-gray-900 mb-2">{plan.name}</h3>
                        <div className="mb-4">
                          <span className="text-3xl font-bold text-gray-900">{plan.price}</span>
                          {plan.period !== 'forever' && plan.period !== 'pricing' && (
                            <span className="text-gray-500">/{plan.period}</span>
                          )}
                        </div>
                        
                        <div className="text-lg font-semibold text-gray-700 mb-6">
                          {plan.storage} Storage
                        </div>

                        <ul className="space-y-3 mb-6">
                          {plan.features.map((feature, index) => (
                            <li key={index} className="flex items-center gap-2 text-sm text-gray-600">
                              <Check className="w-4 h-4 text-green-500 flex-shrink-0" />
                              {feature}
                            </li>
                          ))}
                        </ul>

                        {!isCurrentPlan && (
                          <button
                            onClick={() => handleUpgrade(plan.id)}
                            disabled={processingUpgrade}
                            className={`w-full py-3 px-4 rounded-xl font-semibold transition-all ${
                              plan.id === 'unlimited'
                                ? 'bg-gradient-to-r from-orange-500 to-red-500 text-white hover:shadow-lg'
                                : 'bg-gradient-to-r from-blue-500 to-purple-500 text-white hover:shadow-lg'
                            } disabled:opacity-50 disabled:cursor-not-allowed`}
                          >
                            {processingUpgrade ? (
                              <div className="flex items-center justify-center gap-2">
                                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                Processing...
                              </div>
                            ) : plan.id === 'unlimited' ? (
                              'Contact Sales'
                            ) : (
                              `Upgrade to ${plan.name}`
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Payment Info */}
              <div className="mt-8 p-4 bg-gray-50 rounded-xl">
                <div className="flex items-center gap-2 text-gray-600 mb-2">
                  <CreditCard className="w-4 h-4" />
                  <span className="text-sm font-medium">Secure Payment</span>
                </div>
                <p className="text-xs text-gray-500">
                  All payments are processed securely. You can cancel or change your plan at any time.
                  Storage upgrades take effect immediately.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default StorageMeter;