import { useCallback } from 'react';
import { Shield, AlertCircle } from 'lucide-react';
import type { BankFormData } from '../../../../utils/profileUtils';

interface BankDetailsFormProps {
  bankData: BankFormData;
  setBankData: React.Dispatch<React.SetStateAction<BankFormData>>;
  isEditing: boolean;
}

const BankDetailsForm = ({ bankData, setBankData, isEditing }: BankDetailsFormProps) => {
  const handleChange = useCallback(
    (field: keyof BankFormData) => (e: React.ChangeEvent<HTMLInputElement>) => {
      setBankData((prev) => ({ ...prev, [field]: e.target.value }));
    },
    [setBankData],
  );

  return (
    <div className="bg-white rounded-lg border border-gray-100 shadow-sm p-6">
      <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
        <Shield className="w-5 h-5 text-blue-600" />
        Bank Details
      </h3>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Bank Name</label>
          {isEditing ? (
            <input
              type="text"
              value={bankData.bankName}
              onChange={handleChange('bankName')}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="Enter bank name"
            />
          ) : (
            <p className="text-gray-900 font-medium">{bankData.bankName || '-'}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Account Number</label>
          {isEditing ? (
            <input
              type="text"
              value={bankData.accountNumber}
              onChange={handleChange('accountNumber')}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="Enter account number"
            />
          ) : (
            <p className="text-gray-900 font-medium">{bankData.accountNumber || '-'}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">IFSC Code</label>
          {isEditing ? (
            <input
              type="text"
              value={bankData.ifscCode}
              onChange={handleChange('ifscCode')}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="Enter IFSC code"
            />
          ) : (
            <p className="text-gray-900 font-medium">{bankData.ifscCode || '-'}</p>
          )}
        </div>

        <p className="text-xs text-gray-500 mt-3 p-2 bg-amber-50 rounded flex items-start gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          Bank details require HR approval for security reasons.
        </p>
      </div>
    </div>
  );
};

export default BankDetailsForm;
