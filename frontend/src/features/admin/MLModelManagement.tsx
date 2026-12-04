'use client';

import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { 
  Brain, 
  Play, 
  Pause, 
  RefreshCw, 
  Upload, 
  Download, 
  Settings,
  Activity,
  TrendingUp,
  AlertTriangle,
  CheckCircle,
  Plus,
  Edit,
  Trash2
} from 'lucide-react';

interface MLModel {
  id: string;
  name: string;
  type: string;
  status: 'training' | 'deployed' | 'inactive' | 'error';
  accuracy: number;
  lastTrained: string;
  version: string;
  dataPoints: number;
}

interface TrainingJob {
  id: string;
  modelName: string;
  status: 'running' | 'completed' | 'failed' | 'queued';
  progress: number;
  startTime: string;
  estimatedCompletion: string;
  datasetSize: number;
}

const MLModelManagement: React.FC = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isTrainModalOpen, setIsTrainModalOpen] = useState(false);
  const [selectedModel, setSelectedModel] = useState<MLModel | null>(null);

  const [models] = useState<MLModel[]>([
    {
      id: '1',
      name: 'Demand Forecast LSTM',
      type: 'Time Series',
      status: 'deployed',
      accuracy: 94.2,
      lastTrained: '2025-09-10 14:30:00',
      version: 'v2.1.0',
      dataPoints: 1250000
    },
    {
      id: '2',
      name: 'Category Forecaster',
      type: 'Random Forest',
      status: 'deployed',
      accuracy: 89.7,
      lastTrained: '2025-09-08 09:15:00',
      version: 'v1.8.3',
      dataPoints: 890000
    },
    {
      id: '3',
      name: 'Seasonal Predictor',
      type: 'ARIMA',
      status: 'training',
      accuracy: 87.3,
      lastTrained: '2025-09-14 08:00:00',
      version: 'v1.2.1',
      dataPoints: 2100000
    },
    {
      id: '4',
      name: 'Product Lifecycle Model',
      type: 'Neural Network',
      status: 'inactive',
      accuracy: 91.8,
      lastTrained: '2025-09-05 16:45:00',
      version: 'v3.0.0',
      dataPoints: 750000
    }
  ]);

  const [trainingJobs] = useState<TrainingJob[]>([
    {
      id: '1',
      modelName: 'Seasonal Predictor',
      status: 'running',
      progress: 67,
      startTime: '2025-09-14 08:00:00',
      estimatedCompletion: '2025-09-14 14:30:00',
      datasetSize: 2100000
    },
    {
      id: '2',
      modelName: 'Demand Forecast LSTM',
      status: 'completed',
      progress: 100,
      startTime: '2025-09-10 10:00:00',
      estimatedCompletion: '2025-09-10 14:30:00',
      datasetSize: 1250000
    },
    {
      id: '3',
      modelName: 'Category Forecaster',
      status: 'completed',
      progress: 100,
      startTime: '2025-09-08 06:00:00',
      estimatedCompletion: '2025-09-08 09:15:00',
      datasetSize: 890000
    }
  ]);

  const getModelStatusBadge = (status: string) => {
    switch (status) {
      case 'deployed':
        return <Badge variant="default"><CheckCircle className="mr-1 h-3 w-3" />Deployed</Badge>;
      case 'training':
        return <Badge variant="secondary"><RefreshCw className="mr-1 h-3 w-3 animate-spin" />Training</Badge>;
      case 'inactive':
        return <Badge variant="secondary">Inactive</Badge>;
      case 'error':
        return <Badge variant="destructive"><AlertTriangle className="mr-1 h-3 w-3" />Error</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const getJobStatusBadge = (status: string) => {
    switch (status) {
      case 'running':
        return <Badge variant="default"><Play className="mr-1 h-3 w-3" />Running</Badge>;
      case 'completed':
        return <Badge variant="default"><CheckCircle className="mr-1 h-3 w-3" />Completed</Badge>;
      case 'failed':
        return <Badge variant="destructive"><AlertTriangle className="mr-1 h-3 w-3" />Failed</Badge>;
      case 'queued':
        return <Badge variant="secondary">Queued</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const handleTrainModel = async () => {
    setIsLoading(true);
    // Simulate training start
    await new Promise(resolve => setTimeout(resolve, 2000));
    setIsLoading(false);
    setIsTrainModalOpen(false);
  };

  const handleDeployModel = async (modelId: string) => {
    setIsLoading(true);
    // Simulate deployment
    await new Promise(resolve => setTimeout(resolve, 1500));
    setIsLoading(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">ML Model Management</h2>
          <p className="text-muted-foreground">Manage machine learning models and training jobs</p>
        </div>
        <Dialog open={isTrainModalOpen} onOpenChange={setIsTrainModalOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Train New Model
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Train New Model</DialogTitle>
              <DialogDescription>Configure and start training a new ML model.</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="model-name" className="text-right">Model Name</Label>
                <Input id="model-name" className="col-span-3" placeholder="e.g., Advanced Forecaster" />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="model-type" className="text-right">Model Type</Label>
                <Select>
                  <SelectTrigger className="col-span-3">
                    <SelectValue placeholder="Select model type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="lstm">LSTM Neural Network</SelectItem>
                    <SelectItem value="random-forest">Random Forest</SelectItem>
                    <SelectItem value="arima">ARIMA</SelectItem>
                    <SelectItem value="neural-network">Neural Network</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="dataset" className="text-right">Dataset</Label>
                <Select>
                  <SelectTrigger className="col-span-3">
                    <SelectValue placeholder="Select dataset" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="full">Full Historical Data (3M records)</SelectItem>
                    <SelectItem value="recent">Recent Data (1M records)</SelectItem>
                    <SelectItem value="category">Category Specific (500K records)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="parameters" className="text-right">Parameters</Label>
                <Textarea 
                  id="parameters" 
                  className="col-span-3"
                  placeholder="epochs=100&#10;learning_rate=0.001&#10;batch_size=32"
                  rows={3}
                />
              </div>
            </div>
            <DialogFooter>
              <Button onClick={handleTrainModel} disabled={isLoading}>
                {isLoading ? (
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Play className="mr-2 h-4 w-4" />
                )}
                Start Training
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Tabs defaultValue="models" className="space-y-4">
        <TabsList>
          <TabsTrigger value="models">Models</TabsTrigger>
          <TabsTrigger value="training">Training Jobs</TabsTrigger>
          <TabsTrigger value="performance">Performance</TabsTrigger>
          <TabsTrigger value="datasets">Datasets</TabsTrigger>
        </TabsList>

        <TabsContent value="models" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>ML Models</CardTitle>
              <CardDescription>Manage and monitor your machine learning models</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Model Name</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Accuracy</TableHead>
                    <TableHead>Version</TableHead>
                    <TableHead>Last Trained</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {models.map((model) => (
                    <TableRow key={model.id}>
                      <TableCell className="font-medium">{model.name}</TableCell>
                      <TableCell>{model.type}</TableCell>
                      <TableCell>{getModelStatusBadge(model.status)}</TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <span>{model.accuracy}%</span>
                          <TrendingUp className="h-3 w-3 text-green-500" />
                        </div>
                      </TableCell>
                      <TableCell>{model.version}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {new Date(model.lastTrained).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleDeployModel(model.id)}
                            disabled={isLoading || model.status === 'deployed'}
                          >
                            <Play className="h-3 w-3" />
                          </Button>
                          <Button variant="outline" size="sm">
                            <Settings className="h-3 w-3" />
                          </Button>
                          <Button variant="outline" size="sm">
                            <Download className="h-3 w-3" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="training" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Training Jobs</CardTitle>
              <CardDescription>Monitor active and completed training jobs</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Model Name</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Progress</TableHead>
                    <TableHead>Started</TableHead>
                    <TableHead>Est. Completion</TableHead>
                    <TableHead>Dataset Size</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {trainingJobs.map((job) => (
                    <TableRow key={job.id}>
                      <TableCell className="font-medium">{job.modelName}</TableCell>
                      <TableCell>{getJobStatusBadge(job.status)}</TableCell>
                      <TableCell>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div 
                            className="bg-blue-600 h-2 rounded-full transition-all" 
                            style={{ width: `${job.progress}%` }}
                          ></div>
                        </div>
                        <span className="text-xs text-muted-foreground">{job.progress}%</span>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {new Date(job.startTime).toLocaleString()}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {job.status === 'running' ? new Date(job.estimatedCompletion).toLocaleString() : '-'}
                      </TableCell>
                      <TableCell>{job.datasetSize.toLocaleString()}</TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          {job.status === 'running' && (
                            <Button variant="outline" size="sm">
                              <Pause className="h-3 w-3" />
                            </Button>
                          )}
                          <Button variant="outline" size="sm">
                            <Activity className="h-3 w-3" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="performance" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Average Accuracy</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">90.7%</div>
                <p className="text-xs text-muted-foreground">Across all deployed models</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Active Models</CardTitle>
                <Brain className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">2</div>
                <p className="text-xs text-muted-foreground">Currently serving predictions</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Training Time</CardTitle>
                <Activity className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">4.5h</div>
                <p className="text-xs text-muted-foreground">Average training duration</p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Model Performance Comparison</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {models.map((model) => (
                  <div key={model.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="space-y-1">
                      <p className="font-medium">{model.name}</p>
                      <p className="text-sm text-muted-foreground">{model.type} • {model.version}</p>
                    </div>
                    <div className="flex items-center space-x-4">
                      <div className="text-right">
                        <p className="text-sm font-medium">{model.accuracy}%</p>
                        <p className="text-xs text-muted-foreground">Accuracy</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium">{(model.dataPoints / 1000000).toFixed(1)}M</p>
                        <p className="text-xs text-muted-foreground">Data Points</p>
                      </div>
                      {getModelStatusBadge(model.status)}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="datasets" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Training Datasets</CardTitle>
              <CardDescription>Manage datasets used for model training</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="space-y-1">
                    <p className="font-medium">Full Historical Dataset</p>
                    <p className="text-sm text-muted-foreground">Complete historical sales and demand data</p>
                  </div>
                  <div className="flex items-center space-x-4">
                    <div className="text-right">
                      <p className="text-sm font-medium">3.2M records</p>
                      <p className="text-xs text-muted-foreground">2020-2025</p>
                    </div>
                    <Badge variant="default">Active</Badge>
                  </div>
                </div>

                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="space-y-1">
                    <p className="font-medium">Recent Data (2024-2025)</p>
                    <p className="text-sm text-muted-foreground">Recent sales data for quick training</p>
                  </div>
                  <div className="flex items-center space-x-4">
                    <div className="text-right">
                      <p className="text-sm font-medium">1.1M records</p>
                      <p className="text-xs text-muted-foreground">2024-2025</p>
                    </div>
                    <Badge variant="default">Active</Badge>
                  </div>
                </div>

                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="space-y-1">
                    <p className="font-medium">Category-Specific Dataset</p>
                    <p className="text-sm text-muted-foreground">Filtered data by product categories</p>
                  </div>
                  <div className="flex items-center space-x-4">
                    <div className="text-right">
                      <p className="text-sm font-medium">850K records</p>
                      <p className="text-xs text-muted-foreground">All periods</p>
                    </div>
                    <Badge variant="secondary">Inactive</Badge>
                  </div>
                </div>
              </div>
              
              <div className="flex space-x-2 mt-4">
                <Button variant="outline">
                  <Upload className="mr-2 h-4 w-4" />
                  Upload Dataset
                </Button>
                <Button variant="outline">
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Refresh Data
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default MLModelManagement;
