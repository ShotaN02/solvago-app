/**
 * @file App.jsx
 * @description Root container for Solvago managing authentication, mandatory post-signup
 * profile onboarding, profile editing for both roles, live Cloud DB vendors & jobs,
 * continuous 5-second background polling (including messages, quotes, statuses, and reviews),
 * and the Section 5 User Feedback Survey screen.
 */
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { solvagoApi } from './api/mockApi';

import Header from './components/Header';
import CompareModal from './components/CompareModal';

import AuthPage from './pages/AuthPage';
import ProfileFormPage from './pages/ProfileFormPage';
import ConsumerHome from './pages/consumer/ConsumerHome';
import VendorList from './pages/consumer/VendorList';
import VendorBooking from './pages/consumer/VendorBooking';
import ServiceTracking from './pages/consumer/ServiceTracking';
import VendorDashboard from './pages/vendor/VendorDashboard';
import FeedbackSurvey from './pages/FeedbackSurvey';

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [role, setRole] = useState('consumer'); // 'consumer' | 'vendor'
  const [currentUser, setCurrentUser] = useState(null);

  // 'onboarding' | 'profile' | 'home' | 'vendors' | 'vendor_detail' | 'tracking' | 'survey'
  const [screen, setScreen] = useState('home');
  const [services, setServices] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [selectedVendor, setSelectedVendor] = useState(null);

  const [compareList, setCompareList] = useState([]);
  const [showCompareModal, setShowCompareModal] = useState(false);
  const [job, setJob] = useState(null);

  const refreshServicesAndJobs = useCallback(async (loggedInUser) => {
    try {
      const srvList = await solvagoApi.getServices();
      setServices(srvList);
    } catch {
      // Keep existing services on transient network error
    }

    try {
      const allJobs = await solvagoApi.getAllJobs();
      if (allJobs && allJobs.length > 0) {
        if (loggedInUser?.role === 'vendor' && loggedInUser?.vendorId) {
          const vendorJob = allJobs.find((j) => j.vendorId === loggedInUser.vendorId) || null;
          setJob(vendorJob);
        } else if (loggedInUser?.role === 'consumer' && loggedInUser?.id) {
          const consumerJob = allJobs.find((j) => j.consumerId === loggedInUser.id) || null;
          setJob(consumerJob);
        } else {
          setJob(allJobs[0]);
        }
      } else {
        setJob(null);
      }
    } catch {
      // Keep existing job on transient network error
    }
  }, []);

  // Keep latest values in refs so the 5s interval never resets or goes stale
  const userRef = useRef(currentUser);
  const screenRef = useRef(screen);
  const categoryRef = useRef(selectedCategory);

  useEffect(() => {
    userRef.current = currentUser;
  }, [currentUser]);

  useEffect(() => {
    screenRef.current = screen;
  }, [screen]);

  useEffect(() => {
    categoryRef.current = selectedCategory;
  }, [selectedCategory]);

  // Initial fetch on login / user change
  useEffect(() => {
    if (isAuthenticated && currentUser) {
      refreshServicesAndJobs(currentUser);
    }
  }, [isAuthenticated, currentUser, refreshServicesAndJobs]);

  // Continuous 5-second background polling + immediate refresh on tab focus
  useEffect(() => {
    if (!isAuthenticated) return;

    const runPoll = () => {
      if (document.visibilityState !== 'visible') return;
      const activeUser = userRef.current;
      if (!activeUser) return;

      // Refreshes services, jobs, messages, quotes, statuses, and reviews
      refreshServicesAndJobs(activeUser);

      // Also refresh vendor list when browsing a category
      if (screenRef.current === 'vendors' && categoryRef.current?.id) {
        solvagoApi
          .getVendorsByCategory(categoryRef.current.id)
          .then((list) => setVendors(list))
          .catch(() => {});
      }
    };

    const intervalId = setInterval(runPoll, 5000);
    window.addEventListener('focus', runPoll);

    return () => {
      clearInterval(intervalId);
      window.removeEventListener('focus', runPoll);
    };
  }, [isAuthenticated, refreshServicesAndJobs]);

  const handleAuthSuccess = (user, isNewSignup) => {
    setCurrentUser(user);
    setIsAuthenticated(true);
    if (isNewSignup || !user.profileCompleted) {
      setScreen('onboarding');
    } else {
      setScreen('home');
    }
  };

  const handleProfileSaved = async (updatedUser) => {
    setCurrentUser(updatedUser);
    await refreshServicesAndJobs(updatedUser);
    if (screen === 'onboarding') {
      setScreen('home');
    }
  };

  const handleSelectCategory = async (category) => {
    setSelectedCategory(category);
    setCompareList([]);
    try {
      const list = await solvagoApi.getVendorsByCategory(category.id);
      setVendors(list);
    } catch {
      setVendors([]);
    }
    setScreen('vendors');
  };

  const handleToggleCompare = (vendor) => {
    if (compareList.find((v) => v.id === vendor.id)) {
      setCompareList(compareList.filter((v) => v.id !== vendor.id));
    } else if (compareList.length < 2) {
      setCompareList([...compareList, vendor]);
    }
  };

  const handleSelectVendor = (vendor) => {
    setSelectedVendor(vendor);
    setShowCompareModal(false);
    setScreen('vendor_detail');
  };

  const handleJobCreated = async (newJob) => {
    setJob(newJob);
    await refreshServicesAndJobs(currentUser);
    setScreen('tracking');
  };

  const handleUpdateJob = async (updates) => {
    if (!job) return;
    setJob((prev) => ({ ...prev, ...updates }));
    try {
      const saved = await solvagoApi.updateJob(job.id, updates);
      if (saved) setJob(saved);
    } catch {
      // Keep optimistic state if network hiccups
    }
  };

  const handleDeleteJob = async (jobId) => {
    if (!jobId) return;
    await solvagoApi.deleteJob(jobId);
    setJob(null);
    await refreshServicesAndJobs(currentUser);
  };

  const handleSendMessage = async (sender, text) => {
    if (!job) return;
    setJob((prev) => ({
      ...prev,
      messages: [...(prev.messages || []), { sender, text }],
    }));
    try {
      await solvagoApi.sendMessage(job.id, sender, text);
      await refreshServicesAndJobs(currentUser);
    } catch {
      // Keep optimistic message
    }
  };

  return (
    <div className="flex justify-center bg-slate-900 min-h-screen">
      <div className="w-full max-w-md bg-slate-50 min-h-screen flex flex-col shadow-2xl relative select-none">
        {!isAuthenticated ? (
          <AuthPage role={role} setRole={setRole} onAuthSuccess={handleAuthSuccess} />
        ) : (
          <>
            <Header
              role={role}
              hideNavActions={screen === 'onboarding'}
              onOpenProfile={() => setScreen('profile')}
              onOpenSurvey={() => setScreen('survey')}
              onLogout={() => {
                setIsAuthenticated(false);
                setCurrentUser(null);
                setScreen('home');
              }}
            />

            <main className="flex-1 overflow-y-auto pb-24">
              {screen === 'onboarding' ? (
                <ProfileFormPage
                  user={currentUser}
                  isOnboarding={true}
                  onProfileSaved={handleProfileSaved}
                />
              ) : screen === 'profile' ? (
                <ProfileFormPage
                  user={currentUser}
                  isOnboarding={false}
                  onProfileSaved={handleProfileSaved}
                  onBack={() => setScreen('home')}
                />
              ) : screen === 'survey' ? (
                <FeedbackSurvey role={role} onBack={() => setScreen('home')} />
              ) : role === 'consumer' ? (
                <>
                  {screen === 'home' && (
                    <ConsumerHome
                      user={currentUser}
                      services={services}
                      job={job}
                      onSelectService={handleSelectCategory}
                      onTrackJob={() => setScreen('tracking')}
                      onOpenProfile={() => setScreen('profile')}
                    />
                  )}

                  {screen === 'vendors' && (
                    <VendorList
                      category={selectedCategory}
                      vendors={vendors}
                      compareList={compareList}
                      onToggleCompare={handleToggleCompare}
                      onOpenCompare={() => setShowCompareModal(true)}
                      onSelectVendor={handleSelectVendor}
                      onBack={() => setScreen('home')}
                    />
                  )}

                  {screen === 'vendor_detail' && selectedVendor && (
                    <VendorBooking
                      user={currentUser}
                      category={selectedCategory}
                      vendor={selectedVendor}
                      onJobCreated={handleJobCreated}
                      onBack={() => setScreen('vendors')}
                    />
                  )}

                  {screen === 'tracking' && (
                    <ServiceTracking
                      job={job}
                      onUpdateJob={handleUpdateJob}
                      onSendMessage={handleSendMessage}
                      onOpenSurvey={() => setScreen('survey')}
                      onBack={() => setScreen('home')}
                    />
                  )}
                </>
              ) : (
                <VendorDashboard
                  user={currentUser}
                  job={job}
                  onOpenProfile={() => setScreen('profile')}
                  onUpdateJob={handleUpdateJob}
                  onDeleteJob={handleDeleteJob}
                  onSendMessage={handleSendMessage}
                />
              )}
            </main>
          </>
        )}

        {showCompareModal && (
          <CompareModal
            compareList={compareList}
            onClose={() => setShowCompareModal(false)}
            onSelectVendor={handleSelectVendor}
          />
        )}
      </div>
    </div>
  );
}