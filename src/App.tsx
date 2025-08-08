import React, { useState, useEffect } from 'react';
import { Plus, FileText, Users, Download, LogOut } from 'lucide-react';
import { User } from '@supabase/supabase-js';
import { Voucher } from './lib/supabase';
import { AuthService } from './lib/auth';
import { exportVoucherToPDF, exportVouchersToPDF } from './lib/pdfExport';
import { exportVouchersToCSV, exportEmployeeWiseCSV, exportDebitHeadEmployeeMatrixCSV } from './lib/csvExport';
import AuthScreen from './components/AuthScreen';
import LoadingScreen from './components/LoadingScreen';
import VoucherForm from './components/VoucherForm';
import VoucherList from './components/VoucherList';
import VoucherPreview from './components/VoucherPreview';

type View = 'list' | 'create' | 'edit' | 'preview';

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentView, setCurrentView] = useState<View>('list');
  const [selectedVoucher, setSelectedVoucher] = useState<Voucher | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  useEffect(() => {
    // Check initial auth state
    AuthService.getCurrentUser().then(user => {
      setUser(user);
      setLoading(false);
    });

    // Listen for auth changes
    const { data: { subscription } } = AuthService.onAuthStateChange((user) => {
      setUser(user);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleSignOut = async () => {
    try {
      await AuthService.signOut();
      setUser(null);
      setCurrentView('list');
      setSelectedVoucher(null);
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  const handleAuthSuccess = () => {
    // User state will be updated by the auth state listener
    setCurrentView('list');
  };

  const handleVoucherSave = (voucher: Voucher) => {
    setCurrentView('list');
    setSelectedVoucher(null);
    setRefreshTrigger(prev => prev + 1);
  };

  const handleEditVoucher = (voucher: Voucher) => {
    setSelectedVoucher(voucher);
    setCurrentView('edit');
  };

  const handleViewVoucher = (voucher: Voucher) => {
    setSelectedVoucher(voucher);
    setCurrentView('preview');
  };

  const handleExportPDF = async (vouchers: Voucher[], element?: HTMLElement) => {
    try {
      if (vouchers.length === 1) {
        await exportVoucherToPDF(vouchers[0], element);
      } else {
        await exportVouchersToPDF(vouchers);
      }
    } catch (error) {
      console.error('Error exporting PDF:', error);
      alert('Error exporting PDF. Please try again.');
    }
  };

  const handleExportCSV = (vouchers: Voucher[]) => {
    try {
      exportVouchersToCSV(vouchers);
    } catch (error) {
      console.error('Error exporting CSV:', error);
      alert('Error exporting CSV. Please try again.');
    }
  };

  const handleExportDebitHeadEmployeeCSV = (vouchers: Voucher[]) => {
    try {
      exportDebitHeadEmployeeMatrixCSV(vouchers);
    } catch (error) {
      console.error('Error exporting Debit Head Employee Matrix CSV:', error);
      alert('Error exporting CSV. Please try again.');
    }
  };

  // Show loading screen while checking auth
  if (loading) {
    return <LoadingScreen />;
  }

  // Show auth screen if not authenticated
  if (!user) {
    return <AuthScreen onAuthSuccess={handleAuthSuccess} />;
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <FileText className="w-8 h-8 text-blue-600" />
              <h1 className="text-2xl font-bold text-gray-900">
                5Squad Reimb Voucher System
              </h1>
            </div>
            
            <nav className="flex items-center gap-4">
              <div className="flex items-center gap-3 text-sm text-gray-600 border-r border-gray-300 pr-4">
                <span>Welcome, {user.email}</span>
              </div>
              
              <button
                onClick={() => setCurrentView('list')}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                  currentView === 'list'
                    ? 'bg-blue-100 text-blue-700'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                }`}
              >
                <FileText className="w-4 h-4" />
                Vouchers
              </button>
              
              <button
                onClick={() => {
                  setSelectedVoucher(null);
                  setCurrentView('create');
                }}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Plus className="w-4 h-4" />
                New Voucher
              </button>
              
              <button
                onClick={handleSignOut}
                className="flex items-center gap-2 px-4 py-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {currentView === 'list' && (
          <VoucherList
            onEdit={handleEditVoucher}
            onView={handleViewVoucher}
            onExportPDF={handleExportPDF}
            onExportCSV={handleExportCSV}
            onExportDebitHeadEmployeeCSV={handleExportDebitHeadEmployeeCSV}
            refreshTrigger={refreshTrigger}
          />
        )}

        {(currentView === 'create' || currentView === 'edit') && (
          <VoucherForm
            voucher={selectedVoucher || undefined}
            onSave={handleVoucherSave}
            onCancel={() => {
              setCurrentView('list');
              setSelectedVoucher(null);
            }}
          />
        )}

        {currentView === 'preview' && selectedVoucher && (
          <VoucherPreview
            voucher={selectedVoucher}
            onClose={() => {
              setCurrentView('list');
              setSelectedVoucher(null);
            }}
            onExportPDF={(voucher, element) => handleExportPDF([voucher], element)}
          />
        )}
      </main>
    </div>
  );
}

export default App;