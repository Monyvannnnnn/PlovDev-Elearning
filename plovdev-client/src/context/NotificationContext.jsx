import React, { createContext, useContext, useState, useRef } from 'react';
import { CheckCircle2, AlertTriangle, Info, HelpCircle } from 'lucide-react';

const NotificationContext = createContext(null);

export const useNotification = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotification must be used within a NotificationProvider');
  }
  return context;
};

export const NotificationProvider = ({ children }) => {
  // Alert state
  const [alertOpen, setAlertOpen] = useState(false);
  const [alertConfig, setAlertConfig] = useState({ message: '', type: 'info', title: '' });
  const alertResolveRef = useRef(null);

  // Confirm state
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmConfig, setConfirmConfig] = useState({ message: '', title: '', confirmText: 'Confirm', cancelText: 'Cancel' });
  const confirmResolveRef = useRef(null);

  const showAlert = (message, type = 'info', title = '') => {
    return new Promise((resolve) => {
      let defaultTitle = '';
      if (type === 'success') defaultTitle = 'Success';
      else if (type === 'error') defaultTitle = 'Error';
      else if (type === 'warning') defaultTitle = 'Warning';
      else defaultTitle = 'Notification';

      setAlertConfig({
        message,
        type,
        title: title || defaultTitle
      });
      setAlertOpen(true);
      alertResolveRef.current = resolve;
    });
  };

  const showConfirm = (message, title = 'Confirm Action', confirmText = 'Confirm', cancelText = 'Cancel') => {
    return new Promise((resolve) => {
      setConfirmConfig({
        message,
        title,
        confirmText,
        cancelText
      });
      setConfirmOpen(true);
      confirmResolveRef.current = resolve;
    });
  };

  const handleAlertClose = () => {
    setAlertOpen(false);
    if (alertResolveRef.current) {
      alertResolveRef.current();
      alertResolveRef.current = null;
    }
  };

  const handleConfirmAction = (value) => {
    setConfirmOpen(false);
    if (confirmResolveRef.current) {
      confirmResolveRef.current(value);
      confirmResolveRef.current = null;
    }
  };

  // Helper to render alert icon
  const renderAlertIcon = (type) => {
    switch (type) {
      case 'success':
        return <CheckCircle2 className="h-10 w-10 text-emerald-500" />;
      case 'error':
        return <AlertTriangle className="h-10 w-10 text-red-500" />;
      case 'warning':
        return <AlertTriangle className="h-10 w-10 text-amber-500" />;
      default:
        return <Info className="h-10 w-10 text-blue-500" />;
    }
  };

  return (
    <NotificationContext.Provider value={{ showAlert, showConfirm }}>
      {children}

      {/* Premium Custom Alert Modal */}
      {alertOpen && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
          <div 
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity duration-300"
            onClick={handleAlertClose}
          />
          <div className="relative w-full max-w-sm rounded-[24px] border border-slate-100 bg-white p-6 shadow-2xl backdrop-blur-xl transition-all duration-200 scale-100 animate-in fade-in zoom-in-95">
            <div className="flex flex-col items-center text-center space-y-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-slate-50 shadow-inner">
                {renderAlertIcon(alertConfig.type)}
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-slate-900 leading-tight">
                  {alertConfig.title}
                </h3>
                <p className="text-sm font-medium text-slate-550 leading-relaxed whitespace-pre-wrap">
                  {alertConfig.message}
                </p>
              </div>
            </div>
            <div className="mt-6">
              <button
                type="button"
                onClick={handleAlertClose}
                className="w-full rounded-xl bg-slate-950 py-3 text-sm font-bold text-white shadow-md hover:bg-slate-800 transition active:scale-[0.98] outline-none border-none cursor-pointer"
              >
                Okay
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Premium Custom Confirm Modal */}
      {confirmOpen && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
          <div 
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity duration-300"
            onClick={() => handleConfirmAction(false)}
          />
          <div className="relative w-full max-w-sm rounded-[24px] border border-slate-100 bg-white p-6 shadow-2xl backdrop-blur-xl transition-all duration-200 scale-100 animate-in fade-in zoom-in-95">
            <div className="flex flex-col items-center text-center space-y-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-slate-50 shadow-inner text-amber-500">
                <HelpCircle className="h-10 w-10" />
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-slate-900 leading-tight">
                  {confirmConfig.title}
                </h3>
                <p className="text-sm font-medium text-slate-550 leading-relaxed whitespace-pre-wrap">
                  {confirmConfig.message}
                </p>
              </div>
            </div>
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => handleConfirmAction(false)}
                className="flex-1 rounded-xl border border-slate-200 bg-white py-3 text-sm font-bold text-slate-700 hover:bg-slate-50 transition active:scale-[0.98] cursor-pointer"
              >
                {confirmConfig.cancelText}
              </button>
              <button
                type="button"
                onClick={() => handleConfirmAction(true)}
                className="flex-1 rounded-xl bg-amber-500 py-3 text-sm font-bold text-white shadow-md hover:bg-amber-600 transition active:scale-[0.98] border-none cursor-pointer"
              >
                {confirmConfig.confirmText}
              </button>
            </div>
          </div>
        </div>
      )}
    </NotificationContext.Provider>
  );
};
