'use client';

import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { 
  FileText, 
  Download, 
  Calendar, 
  Clock, 
  RefreshCw,
  Eye,
  Share,
  Settings,
  Filter,
  BarChart3,
  TrendingUp,
  Users,
  Database
} from 'lucide-react';

interface Report {
  id: string;
  name: string;
  type: 'weekly' | 'monthly' | 'quarterly' | 'custom';
  status: 'completed' | 'generating' | 'scheduled' | 'failed';
  createdAt: string;
  author: string;
  size: string;
  downloads: number;
}

const AnalyticsReports: React.FC = () => {
  const [selectedReportType, setSelectedReportType] = useState('all');
  const [selectedTimeframe, setSelectedTimeframe] = useState('30d');
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);

  const [reports] = useState<Report[]>([
    {
      id: '1',
      name: 'Weekly Forecast Summary',
      type: 'weekly',
      status: 'completed',
      createdAt: '2025-09-14 09:00:00',
      author: 'System Generated',
      size: '2.3 MB',
      downloads: 23
    },
    {
      id: '2',
      name: 'Monthly Performance Analysis',
      type: 'monthly',
      status: 'completed',
      createdAt: '2025-09-01 02:00:00',
      author: 'John Doe',
      size: '5.7 MB',
      downloads: 45
    },
    {
      id: '3',
      name: 'Category Deep Dive Report',
      type: 'custom',
      status: 'completed',
      createdAt: '2025-09-12 14:30:00',
      author: 'Jane Smith',
      size: '8.1 MB',
      downloads: 12
    },
    {
      id: '4',
      name: 'Q3 2025 Quarterly Review',
      type: 'quarterly',
      status: 'generating',
      createdAt: '2025-09-14 10:00:00',
      author: 'System Generated',
      size: '-',
      downloads: 0
    },
    {
      id: '5',
      name: 'Model Accuracy Assessment',
      type: 'custom',
      status: 'scheduled',
      createdAt: '2025-09-15 08:00:00',
      author: 'Mike Johnson',
      size: '-',
      downloads: 0
    }
  ]);

  const reportTemplates = [
    {
      id: 'forecast-summary',
      name: 'Forecast Summary Report',
      description: 'Comprehensive overview of forecast accuracy and performance',
      type: 'weekly',
      estimatedTime: '5-10 minutes'
    },
    {
      id: 'performance-analysis',
      name: 'Performance Analysis',
      description: 'Detailed analysis of model performance and accuracy trends',
      type: 'monthly',
      estimatedTime: '10-15 minutes'
    },
    {
      id: 'category-breakdown',
      name: 'Category Breakdown',
      description: 'Category-specific analysis with demand patterns',
      type: 'custom',
      estimatedTime: '8-12 minutes'
    },
    {
      id: 'executive-summary',
      name: 'Executive Summary',
      description: 'High-level overview for management and stakeholders',
      type: 'monthly',
      estimatedTime: '3-5 minutes'
    }
  ];

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return <Badge variant="default">Completed</Badge>;
      case 'generating':
        return <Badge variant="secondary"><RefreshCw className="mr-1 h-3 w-3 animate-spin" />Generating</Badge>;
      case 'scheduled':
        return <Badge variant="outline"><Clock className="mr-1 h-3 w-3" />Scheduled</Badge>;
      case 'failed':
        return <Badge variant="destructive">Failed</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const getTypeBadge = (type: string) => {
    const variants = {
      weekly: 'default',
      monthly: 'secondary',
      quarterly: 'outline',
      custom: 'destructive'
    } as const;
    
    return <Badge variant={variants[type as keyof typeof variants] || 'secondary'}>{type}</Badge>;
  };

  const handleGenerateReport = async (templateId: string) => {
    setIsGenerating(true);
    // Simulate report generation
    await new Promise(resolve => setTimeout(resolve, 3000));
    setIsGenerating(false);
  };

  const handleDownloadReport = (reportId: string) => {
    console.log(`Downloading report: ${reportId}`);
  };

  const handleViewReport = (report: Report) => {
    setSelectedReport(report);
  };

  const filteredReports = reports.filter(report => {
    if (selectedReportType === 'all') return true;
    return report.type === selectedReportType;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Analytics Reports</h2>
          <p className="text-muted-foreground">Generate and manage analytics reports</p>
        </div>
        <Dialog>
          <DialogTrigger asChild>
            <Button>
              <FileText className="mr-2 h-4 w-4" />
              Generate Report
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Generate New Report</DialogTitle>
              <DialogDescription>Choose a report template to generate</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              {reportTemplates.map((template) => (
                <div key={template.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50">
                  <div className="space-y-1">
                    <p className="font-medium">{template.name}</p>
                    <p className="text-sm text-muted-foreground">{template.description}</p>
                    <div className="flex items-center space-x-2">
                      {getTypeBadge(template.type)}
                      <span className="text-xs text-muted-foreground">
                        <Clock className="inline h-3 w-3 mr-1" />
                        {template.estimatedTime}
                      </span>
                    </div>
                  </div>
                  <Button 
                    onClick={() => handleGenerateReport(template.id)}
                    disabled={isGenerating}
                  >
                    {isGenerating ? (
                      <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <FileText className="mr-2 h-4 w-4" />
                    )}
                    Generate
                  </Button>
                </div>
              ))}
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Filters */}
      <div className="flex items-center space-x-4">
        <div className="flex items-center space-x-2">
          <Filter className="h-4 w-4 text-muted-foreground" />
          <Select value={selectedReportType} onValueChange={setSelectedReportType}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="weekly">Weekly</SelectItem>
              <SelectItem value="monthly">Monthly</SelectItem>
              <SelectItem value="quarterly">Quarterly</SelectItem>
              <SelectItem value="custom">Custom</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center space-x-2">
          <Calendar className="h-4 w-4 text-muted-foreground" />
          <Select value={selectedTimeframe} onValueChange={setSelectedTimeframe}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7d">Last 7 days</SelectItem>
              <SelectItem value="30d">Last 30 days</SelectItem>
              <SelectItem value="90d">Last 90 days</SelectItem>
              <SelectItem value="1y">Last year</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Reports</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{reports.length}</div>
            <p className="text-xs text-muted-foreground">Generated this month</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Downloads</CardTitle>
            <Download className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {reports.reduce((sum, report) => sum + report.downloads, 0)}
            </div>
            <p className="text-xs text-muted-foreground">Across all reports</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg. Generation Time</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">8.5 min</div>
            <p className="text-xs text-muted-foreground">For standard reports</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">12</div>
            <p className="text-xs text-muted-foreground">Generating reports</p>
          </CardContent>
        </Card>
      </div>

      {/* Reports Table */}
      <Card>
        <CardHeader>
          <CardTitle>Report History</CardTitle>
          <CardDescription>View and download generated reports</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Report Name</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Created</TableHead>
                <TableHead>Author</TableHead>
                <TableHead>Size</TableHead>
                <TableHead>Downloads</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredReports.map((report) => (
                <TableRow key={report.id}>
                  <TableCell className="font-medium">{report.name}</TableCell>
                  <TableCell>{getTypeBadge(report.type)}</TableCell>
                  <TableCell>{getStatusBadge(report.status)}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {new Date(report.createdAt).toLocaleDateString()}
                  </TableCell>
                  <TableCell className="text-sm">{report.author}</TableCell>
                  <TableCell className="text-sm">{report.size}</TableCell>
                  <TableCell className="text-sm">{report.downloads}</TableCell>
                  <TableCell>
                    <div className="flex items-center space-x-2">
                      {report.status === 'completed' && (
                        <>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleViewReport(report)}
                          >
                            <Eye className="h-3 w-3" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleDownloadReport(report.id)}
                          >
                            <Download className="h-3 w-3" />
                          </Button>
                          <Button variant="outline" size="sm">
                            <Share className="h-3 w-3" />
                          </Button>
                        </>
                      )}
                      {report.status === 'scheduled' && (
                        <Button variant="outline" size="sm">
                          <Settings className="h-3 w-3" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Report Preview Dialog */}
      <Dialog open={!!selectedReport} onOpenChange={() => setSelectedReport(null)}>
        <DialogContent className="max-w-4xl max-h-[80vh]">
          <DialogHeader>
            <DialogTitle>{selectedReport?.name}</DialogTitle>
            <DialogDescription>
              Generated on {selectedReport && new Date(selectedReport.createdAt).toLocaleString()}
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <div className="h-96 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center">
              <div className="text-center">
                <FileText className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                <p className="text-gray-500">Report Preview</p>
                <p className="text-sm text-muted-foreground mt-2">
                  {selectedReport?.name} - {selectedReport?.size}
                </p>
                <div className="mt-4 space-y-4 text-left max-w-md">
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <h4 className="font-medium mb-2">Executive Summary</h4>
                    <p className="text-sm text-muted-foreground">
                      Forecast accuracy improved by 2.1% this period, with Electronics category 
                      showing the highest performance at 96.2% accuracy.
                    </p>
                  </div>
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <h4 className="font-medium mb-2">Key Metrics</h4>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div className="flex items-center space-x-2">
                        <BarChart3 className="h-4 w-4 text-blue-500" />
                        <span>94.2% Avg Accuracy</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <TrendingUp className="h-4 w-4 text-green-500" />
                        <span>12,547 Forecasts</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Database className="h-4 w-4 text-purple-500" />
                        <span>247 Categories</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Clock className="h-4 w-4 text-orange-500" />
                        <span>1.3s Avg Time</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AnalyticsReports;
