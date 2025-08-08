import React, { useState, useEffect } from 'react';
import { Search, Plus } from 'lucide-react';
import { supabase, Employee, isSupabaseConfigured } from '../lib/supabase';

interface EmployeeSelectProps {
  value: string;
  onChange: (employeeId: string, employeeName: string) => void;
  className?: string;
}

export default function EmployeeSelect({ value, onChange, className = '' }: EmployeeSelectProps) {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [filteredEmployees, setFilteredEmployees] = useState<Employee[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [newEmployeeName, setNewEmployeeName] = useState('');
  const [newEmployeeEmail, setNewEmployeeEmail] = useState('');

  // Check if Supabase is configured
  if (!isSupabaseConfigured()) {
    return (
      <div className={`relative ${className}`}>
        <input
          type="text"
          value="Database not connected"
          disabled
          className="w-full px-3 py-2 border border-red-300 rounded-lg bg-red-50 text-red-600"
        />
      </div>
    );
  }

  useEffect(() => {
    fetchEmployees();
  }, []);

  useEffect(() => {
    if (value && employees.length > 0) {
      const employee = employees.find(emp => emp.id === value);
      setSelectedEmployee(employee || null);
      if (employee) {
        setSearchTerm(employee.name);
      }
    }
  }, [value, employees]);

  useEffect(() => {
    if (searchTerm) {
      const filtered = employees.filter(emp =>
        emp.name.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredEmployees(filtered);
    } else {
      setFilteredEmployees(employees);
    }
  }, [searchTerm, employees]);

  const fetchEmployees = async () => {
    try {
      const { data, error } = await supabase
        .from('employees')
        .select('*')
        .order('name');

      if (error) throw error;
      setEmployees(data || []);
      setFilteredEmployees(data || []);
    } catch (error) {
      console.error('Error fetching employees:', error);
    }
  };

  const createEmployee = async () => {
    if (!newEmployeeName.trim()) return;

    try {
      const { data, error } = await supabase
        .from('employees')
        .insert({
          name: newEmployeeName.trim(),
          email: newEmployeeEmail.trim() || null
        })
        .select()
        .single();

      if (error) throw error;

      await fetchEmployees();
      onChange(data.id, data.name);
      setIsCreating(false);
      setNewEmployeeName('');
      setNewEmployeeEmail('');
      setIsOpen(false);
    } catch (error) {
      console.error('Error creating employee:', error);
      alert('Error creating employee. Name might already exist.');
    }
  };

  const selectEmployee = (employee: Employee) => {
    setSelectedEmployee(employee);
    setSearchTerm(employee.name);
    onChange(employee.id, employee.name);
    setIsOpen(false);
  };

  return (
    <div className={`relative ${className}`}>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          placeholder="Search or select employee..."
          className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          required
        />
      </div>

      {isOpen && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-y-auto">
          {!isCreating && (
            <button
              onClick={() => setIsCreating(true)}
              className="w-full px-4 py-2 text-left hover:bg-gray-50 flex items-center gap-2 border-b border-gray-200"
            >
              <Plus className="w-4 h-4" />
              Add new employee
            </button>
          )}

          {isCreating && (
            <div className="p-4 border-b border-gray-200">
              <input
                type="text"
                value={newEmployeeName}
                onChange={(e) => setNewEmployeeName(e.target.value)}
                placeholder="Employee name"
                className="w-full mb-2 px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500"
                autoFocus
              />
              <input
                type="email"
                value={newEmployeeEmail}
                onChange={(e) => setNewEmployeeEmail(e.target.value)}
                placeholder="Email (optional)"
                className="w-full mb-2 px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500"
              />
              <div className="flex gap-2">
                <button
                  onClick={createEmployee}
                  className="px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700"
                >
                  Add
                </button>
                <button
                  onClick={() => setIsCreating(false)}
                  className="px-3 py-1 bg-gray-300 text-gray-700 rounded hover:bg-gray-400"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {filteredEmployees.map((employee) => (
            <button
              key={employee.id}
              onClick={() => selectEmployee(employee)}
              className="w-full px-4 py-2 text-left hover:bg-gray-50 flex flex-col"
            >
              <span className="font-medium">{employee.name}</span>
              {employee.email && (
                <span className="text-sm text-gray-500">{employee.email}</span>
              )}
            </button>
          ))}

          {filteredEmployees.length === 0 && !isCreating && searchTerm && (
            <div className="px-4 py-2 text-gray-500">No employees found</div>
          )}

          <button
            onClick={() => setIsOpen(false)}
            className="w-full px-4 py-2 text-center text-gray-500 hover:bg-gray-50 border-t border-gray-200"
          >
            Close
          </button>
        </div>
      )}
    </div>
  );
}