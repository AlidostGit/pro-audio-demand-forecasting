'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Edit2, Trash2, RefreshCw, CheckCircle } from 'lucide-react';
import { API_BASE } from '@/lib/apiBase';

interface SubmittedOverride {
  overrideId: number;
  sku: string;
  materialName: string;
  tier: string;
  division: string;
  brand: string;
  systemDemand: number;
  overrideDemand: number;
  systemFulfillment: number;
  overrideFulfillment: number;
  overrideReason: string;
  impactCategory: string;
  submittedByName: string;
  submissionDate: string;
  priorityLevel: string;
}

interface SubmittedOverridesCardProps {
  brand: string;
  category: string;
  onEditOverride?: (overrideId: number) => void;
}

export default function SubmittedOverridesCard({ brand, category, onEditOverride }: SubmittedOverridesCardProps) {
  const [overrides, setOverrides] = useState<SubmittedOverride[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  
  // Edit dialog state
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingOverride, setEditingOverride] = useState<SubmittedOverride | null>(null);
  const [editDemand, setEditDemand] = useState<number>(0);
  const [editMonthlyDemand, setEditMonthlyDemand] = useState<number[]>(Array(12).fill(0));
  const [editReason, setEditReason] = useState<string>('');
  const [editImpactCategory, setEditImpactCategory] = useState<string>('');
  const [editConfidence, setEditConfidence] = useState<string>('');

  const fetchOverrides = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const token = localStorage.getItem('token');
      
      if (!token) {
        console.error('No token found in localStorage');
        setError('Not authenticated. Please log in again.');
        setLoading(false);
        return;
      }
      
      // Decode token to get user email
      let userEmail = '';
      try {
        const payload = JSON.parse(atob(token?.split('.')[1] || ''));
        userEmail = payload.email || '';
        console.log('Fetching overrides for user:', userEmail);
      } catch (e) {
        console.error('Failed to decode token:', e);
        setError('Invalid authentication token');
        setLoading(false);
        return;
      }
      
      // Build query params
      const params = new URLSearchParams({
        limit: '50'
      });
      
      // Note: Don't filter by brand/category for "My Submitted Overrides"
      // Show ALL user's overrides regardless of current dashboard filters
      // This provides complete visibility of all analyst's submissions
      
      const response = await fetch(`${API_BASE}/sku-drilldown/my-overrides?${params.toString()}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch submitted overrides');
      }

      const data = await response.json();
      if (data.success && data.data.overrides) {
        setOverrides(data.data.overrides);
      }
    } catch (err: any) {
      console.error('Error fetching submitted overrides:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOverrides();
  }, [brand, category]);

  const handleEdit = (override: SubmittedOverride) => {
    setEditingOverride(override);
    setEditDemand(override.overrideDemand);
    // Initialize monthly demand - distribute total evenly across 12 months
    const monthlyValue = Math.round(override.overrideDemand / 12);
    setEditMonthlyDemand(Array(12).fill(monthlyValue));
    setEditReason(override.overrideReason);
    setEditImpactCategory(override.impactCategory);
    setEditConfidence('High'); // Default, adjust if stored
    setIsEditDialogOpen(true);
  };

  const handleMonthlyDemandChange = (monthIndex: number, value: number) => {
    const newMonthly = [...editMonthlyDemand];
    newMonthly[monthIndex] = value;
    setEditMonthlyDemand(newMonthly);
    // Update total demand
    const total = newMonthly.reduce((sum, val) => sum + val, 0);
    setEditDemand(total);
  };

  const handleUpdateOverride = async () => {
    if (!editingOverride) return;

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE}/sku-drilldown/override/${editingOverride.overrideId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          monthly_demand: editMonthlyDemand,
          override_reason: editReason,
          impact_category: editImpactCategory,
          confidence_level: editConfidence
        })
      });

      if (!response.ok) {
        throw new Error('Failed to update override');
      }

      // Refresh list and close dialog
      fetchOverrides();
      setIsEditDialogOpen(false);
      setEditingOverride(null);
    } catch (err: any) {
      alert(`Error updating override: ${err.message}`);
    }
  };

  const handleDelete = async (overrideId: number) => {
    if (!confirm('Are you sure you want to delete this override?')) {
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE}/sku-drilldown/override/${overrideId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to delete override');
      }

      // Refresh list
      fetchOverrides();
    } catch (err: any) {
      alert(`Error deleting override: ${err.message}`);
    }
  };

  const getPriorityBadge = (level: string) => {
    const variants: Record<string, 'destructive' | 'default' | 'secondary' | 'outline'> = {
      'CRITICAL': 'destructive',
      'HIGH': 'default',
      'MEDIUM': 'secondary',
      'LOW': 'outline'
    };
    return <Badge variant={variants[level] || 'outline'}>{level}</Badge>;
  };

  const calculateDelta = (override: number, system: number): { value: number, percent: number } => {
    const delta = override - system;
    const percent = system !== 0 ? ((delta / system) * 100) : 0;
    return { value: delta, percent };
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>My Submitted Overrides</CardTitle>
          <CardDescription>Loading...</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>My Submitted Overrides</CardTitle>
          <CardDescription className="text-red-500">Error: {error}</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>My Submitted Overrides</CardTitle>
            <CardDescription>
              Final overrides submitted from SKU Drill-Down. Edit or delete before final execution.
            </CardDescription>
          </div>
          <Button variant="outline" size="sm" onClick={fetchOverrides}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {overrides.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <CheckCircle className="h-12 w-12 mx-auto mb-3 text-gray-300" />
            <p>No submitted overrides found</p>
            <p className="text-sm">Submit overrides from the SKU Drill-Down page above</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>SKU</TableHead>
                  <TableHead>Material</TableHead>
                  <TableHead className="text-right">System Demand</TableHead>
                  <TableHead className="text-right">Override Demand</TableHead>
                  <TableHead className="text-right">Delta</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead>Priority</TableHead>
                  <TableHead>Submitted</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {overrides.map((override) => {
                  const delta = calculateDelta(override.overrideDemand, override.systemDemand);
                  const deltaColor = delta.value > 0 ? 'text-green-600' : delta.value < 0 ? 'text-red-600' : 'text-gray-600';
                  
                  return (
                    <TableRow key={override.overrideId}>
                      <TableCell className="font-mono text-sm">{override.sku}</TableCell>
                      <TableCell className="max-w-xs truncate">{override.materialName}</TableCell>
                      <TableCell className="text-right">{override.systemDemand.toLocaleString()}</TableCell>
                      <TableCell className="text-right font-semibold">{override.overrideDemand.toLocaleString()}</TableCell>
                      <TableCell className={`text-right font-semibold ${deltaColor}`}>
                        {delta.value > 0 && '+'}{delta.value.toLocaleString()} ({delta.percent.toFixed(1)}%)
                      </TableCell>
                      <TableCell className="max-w-xs truncate text-sm">{override.overrideReason}</TableCell>
                      <TableCell>{getPriorityBadge(override.priorityLevel)}</TableCell>
                      <TableCell className="text-sm text-gray-500">
                        {new Date(override.submissionDate).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex gap-2 justify-end">
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            onClick={() => handleEdit(override)}
                            title="Edit Override"
                          >
                            <Edit2 className="h-4 w-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            onClick={() => handleDelete(override.overrideId)}
                            className="text-red-600 hover:text-red-700"
                            title="Delete Override"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
      
      {/* Edit Override Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Override - Monthly Demand</DialogTitle>
            <DialogDescription>
              Update monthly demand values for {editingOverride?.sku} - {editingOverride?.materialName}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>SKU</Label>
                <Input value={editingOverride?.sku || ''} disabled />
              </div>
              <div>
                <Label>Material</Label>
                <Input value={editingOverride?.materialName || ''} disabled />
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>System Demand (Total)</Label>
                <Input value={editingOverride?.systemDemand.toLocaleString() || ''} disabled />
              </div>
              <div>
                <Label>Override Demand (Total)</Label>
                <Input value={editDemand.toLocaleString()} disabled className="font-semibold" />
              </div>
            </div>

            {/* Monthly Demand Grid */}
            <div className="border rounded-lg p-4 bg-slate-50">
              <Label className="text-base font-semibold mb-3 block">Monthly Demand Values *</Label>
              <div className="grid grid-cols-4 gap-3">
                {['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map((month, index) => (
                  <div key={index}>
                    <Label className="text-xs text-slate-600">{month} (M{index + 1})</Label>
                    <Input 
                      type="number" 
                      value={editMonthlyDemand[index]} 
                      onChange={(e) => handleMonthlyDemandChange(index, Number(e.target.value))}
                      placeholder="0"
                      className="mt-1"
                      min="0"
                    />
                  </div>
                ))}
              </div>
            </div>
            
            <div>
              <Label>Override Reason *</Label>
              <Textarea 
                value={editReason}
                onChange={(e) => setEditReason(e.target.value)}
                placeholder="Enter reason for override"
                rows={3}
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Impact Category *</Label>
                <Select value={editImpactCategory} onValueChange={setEditImpactCategory}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Supply Constraint">Supply Constraint</SelectItem>
                    <SelectItem value="Demand Spike">Demand Spike</SelectItem>
                    <SelectItem value="Seasonal Adjustment">Seasonal Adjustment</SelectItem>
                    <SelectItem value="Promotional Activity">Promotional Activity</SelectItem>
                    <SelectItem value="Market Intelligence">Market Intelligence</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Confidence Level *</Label>
                <Select value={editConfidence} onValueChange={setEditConfidence}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select confidence" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="High">High</SelectItem>
                    <SelectItem value="Medium">Medium</SelectItem>
                    <SelectItem value="Low">Low</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            <div className="flex justify-end gap-2 pt-4">
              <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
                Cancel
              </Button>
              <Button 
                onClick={handleUpdateOverride}
                disabled={!editDemand || !editReason || !editImpactCategory || !editConfidence}
              >
                Update Override
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
