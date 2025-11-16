'use client';

import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import {
  CloudArrowUpIcon,
  RocketLaunchIcon,
  ScaleIcon,
  CheckCircleIcon,
  XCircleIcon,
  ClockIcon,
  DocumentIcon,
  PhotoIcon,
} from '@heroicons/react/24/outline';

export default function UploadPage() {
  const [uploadedFiles, setUploadedFiles] = useState<any[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const newFiles = acceptedFiles.map(file => ({
      id: Math.random().toString(36).substr(2, 9),
      file,
      name: file.name,
      size: file.size,
      type: file.type,
      status: 'uploading' as const,
      progress: 0,
    }));

    setUploadedFiles(prev => [...prev, ...newFiles]);

    // Simulate upload progress
    newFiles.forEach(fileObj => {
      const interval = setInterval(() => {
        setUploadedFiles(prev =>
          prev.map(f =>
            f.id === fileObj.id && f.progress < 100
              ? { ...f, progress: f.progress + 10 }
              : f
          )
        );
      }, 200);

      setTimeout(() => {
        clearInterval(interval);
        setUploadedFiles(prev =>
          prev.map(f =>
            f.id === fileObj.id
              ? { ...f, status: 'completed' as const, progress: 100 }
              : f
          )
        );
      }, 2000);
    });
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.png', '.jpg', '.jpeg', '.gif', '.webp']
    },
    multiple: true,
  });

  const handleOptimize = () => {
    setIsAnalyzing(true);
    // Simulate analysis
    setTimeout(() => {
      setIsAnalyzing(false);
      // Navigate to optimize page
      window.location.href = '/optimize';
    }, 2000);
  };

  const handleViewCompare = () => {
    window.location.href = '/compare';
  };

  const removeFile = (fileId: string) => {
    setUploadedFiles(prev => prev.filter(f => f.id !== fileId));
  };

  const completedFiles = uploadedFiles.filter(f => f.status === 'completed').length;
  const totalFiles = uploadedFiles.length;
  const overallProgress = totalFiles > 0 ? (completedFiles / totalFiles) * 100 : 0;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-primary/20 to-primary/10 rounded-2xl mb-4">
            <CloudArrowUpIcon className="h-6 w-6 text-primary" />
          </div>
          <h1 className="text-4xl font-bold bg-gradient-to-r from-foreground via-foreground to-foreground/80 bg-clip-text text-transparent mb-3">
            Upload & Analyze
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Upload competitor screenshots for AI-powered analysis and optimization recommendations
          </p>
          <div className="flex items-center justify-center space-x-6 mt-6">
            <div className="flex items-center space-x-2 px-4 py-2 bg-green-500/10 rounded-full">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              <span className="text-green-600 font-medium">OCR Processing</span>
            </div>
            <div className="flex items-center space-x-2 px-4 py-2 bg-blue-500/10 rounded-full">
              <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
              <span className="text-blue-600 font-medium">AI Analysis</span>
            </div>
            <div className="flex items-center space-x-2 px-4 py-2 bg-purple-500/10 rounded-full">
              <div className="w-2 h-2 bg-purple-500 rounded-full animate-pulse"></div>
              <span className="text-purple-600 font-medium">Smart Recommendations</span>
            </div>
          </div>
        </div>

        {/* Upload Progress Tracker */}
        <div className="bg-gradient-to-br from-card via-card to-card/80 border border-border/50 rounded-2xl p-8 shadow-lg backdrop-blur-sm">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-3">
              <div className="inline-flex items-center justify-center w-10 h-10 bg-gradient-to-br from-primary/20 to-primary/10 rounded-xl">
                <DocumentIcon className="h-5 w-5 text-primary" />
              </div>
              <h3 className="text-xl font-bold text-foreground">Upload Progress</h3>
            </div>
            <div className="flex items-center space-x-6">
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                <span className="text-green-500 font-medium">Completed: {completedFiles}</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-muted-foreground/60 rounded-full"></div>
                <span className="text-muted-foreground font-medium">Total: {totalFiles}</span>
              </div>
              <div className="px-3 py-1 bg-primary/10 text-primary font-bold rounded-full text-lg">
                {Math.round(overallProgress)}%
              </div>
            </div>
          </div>
          <div className="relative mb-6">
            <div className="w-full bg-muted/60 rounded-full h-3 overflow-hidden">
              <div
                className="bg-gradient-to-r from-purple-600 via-purple-500 to-blue-600 h-3 rounded-full transition-all duration-500 ease-out shadow-lg"
                style={{ width: `${overallProgress}%` }}
              ></div>
            </div>
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-pulse"></div>
          </div>
          <div className="flex justify-center">
            <button
              onClick={handleOptimize}
              disabled={completedFiles === 0 || isAnalyzing}
              className="group px-8 py-4 bg-gradient-to-r from-purple-600 via-purple-500 to-blue-600 text-white rounded-2xl hover:from-purple-700 hover:via-purple-600 hover:to-blue-700 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-3 shadow-lg hover:shadow-xl transform hover:-translate-y-1 disabled:transform-none disabled:shadow-none"
            >
              <RocketLaunchIcon className={`h-6 w-6 ${isAnalyzing ? 'animate-spin' : 'group-hover:animate-bounce'}`} />
              <span className="text-lg font-semibold">{isAnalyzing ? 'Analyzing...' : 'Optimize'}</span>
            </button>
          </div>
        </div>

        {/* Main Upload Area */}
        <div className="bg-gradient-to-br from-card to-card/80 border border-border/50 rounded-2xl p-8 shadow-lg backdrop-blur-sm">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-primary/20 to-primary/10 rounded-full mb-4">
              <CloudArrowUpIcon className="h-6 w-6 text-primary" />
            </div>
            <h3 className="text-2xl font-bold text-foreground mb-2 bg-gradient-to-r from-foreground to-foreground/80 bg-clip-text">
              Upload competitor screenshots
            </h3>
            <p className="text-muted-foreground text-lg">Drag and drop your files here or browse to select</p>
          </div>

          <div
            {...getRootProps()}
            className={`relative border-2 border-dashed rounded-2xl p-16 text-center transition-all duration-300 cursor-pointer overflow-hidden ${
              isDragActive
                ? 'border-primary bg-gradient-to-br from-primary/10 to-primary/5 scale-105 shadow-xl'
                : 'border-border/60 hover:border-primary/70 hover:bg-gradient-to-br hover:from-primary/5 hover:to-primary/10 hover:shadow-lg hover:scale-[1.02]'
            }`}
          >
            <input {...getInputProps()} />
            <div className="flex flex-col items-center relative z-10">
              <div className={`transition-all duration-300 ${isDragActive ? 'scale-110' : 'hover:scale-105'}`}>
                <CloudArrowUpIcon className="h-6 w-6 text-muted-foreground/70 mb-6" />
              </div>
              {isDragActive ? (
                <div className="space-y-2">
                  <p className="text-xl text-primary font-semibold animate-pulse">Drop the files here...</p>
                  <p className="text-primary/80">Release to upload</p>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-xl text-foreground font-semibold">
                    Drag & drop files here, or click to browse
                  </p>
                  <p className="text-muted-foreground">
                    Supports PNG, JPG, JPEG, GIF, WebP (max 10MB each)
                  </p>
                  <button className="mt-4 px-8 py-4 bg-gradient-to-r from-primary to-primary/90 text-primary-foreground rounded-xl hover:from-primary/90 hover:to-primary font-medium transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5">
                    Browse Files
                  </button>
                </div>
              )}
            </div>
            {/* Animated background elements */}
            <div className="absolute inset-0 opacity-5">
              <div className="absolute top-4 left-4 w-8 h-8 bg-primary rounded-full animate-ping"></div>
              <div className="absolute top-8 right-8 w-6 h-6 bg-primary/60 rounded-full animate-pulse"></div>
              <div className="absolute bottom-6 left-6 w-4 h-4 bg-primary/40 rounded-full animate-bounce"></div>
            </div>
          </div>
        </div>

        {/* Uploaded Files List */}
        {uploadedFiles.length > 0 && (
          <div className="bg-gradient-to-br from-card to-card/80 border border-border/50 rounded-2xl p-6 shadow-lg backdrop-blur-sm">
            <div className="flex items-center mb-6">
              <div className="inline-flex items-center justify-center w-10 h-10 bg-gradient-to-br from-primary/20 to-primary/10 rounded-xl mr-3">
                <DocumentIcon className="h-5 w-5 text-primary" />
              </div>
              <h3 className="text-xl font-bold text-foreground">Uploaded Files</h3>
              <span className="ml-2 px-3 py-1 bg-primary/10 text-primary text-sm font-medium rounded-full">
                {uploadedFiles.length}
              </span>
            </div>
            <div className="space-y-3">
              {uploadedFiles.map((fileObj) => (
                <div key={fileObj.id} className="group flex items-center justify-between p-5 bg-gradient-to-r from-muted/20 to-muted/10 border border-border/30 rounded-xl hover:border-primary/30 transition-all duration-200 hover:shadow-md">
                  <div className="flex items-center space-x-4">
                    <div className="relative">
                      <div className="w-12 h-12 bg-gradient-to-br from-primary/20 to-primary/10 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform duration-200">
                        <PhotoIcon className="h-6 w-6 text-primary" />
                      </div>
                      {fileObj.status === 'completed' && (
                        <div className="absolute -top-1 -right-1 w-4 h-4 bg-green-500 rounded-full flex items-center justify-center">
                          <CheckCircleIcon className="h-2.5 w-2.5 text-white" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors">
                        {fileObj.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {(fileObj.size / 1024 / 1024).toFixed(2)} MB
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-3">
                    {fileObj.status === 'uploading' && (
                      <div className="flex items-center space-x-2 px-3 py-1 bg-yellow-500/10 rounded-lg">
                        <div className="animate-spin h-4 w-4 border border-yellow-500 border-t-transparent rounded-full"></div>
                        <span className="text-sm text-yellow-600 font-medium">{fileObj.progress}%</span>
                      </div>
                    )}
                    {fileObj.status === 'completed' && (
                      <div className="flex items-center space-x-2 px-3 py-1 bg-green-500/10 rounded-lg">
                        <CheckCircleIcon className="h-4 w-4 text-green-500" />
                        <span className="text-sm text-green-600 font-medium">Complete</span>
                      </div>
                    )}
                    <button
                      onClick={() => removeFile(fileObj.id)}
                      className="p-2 text-red-500 hover:text-red-600 hover:bg-red-500/10 rounded-lg transition-all duration-200 hover:scale-110"
                    >
                      <XCircleIcon className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-6">
          <button
            onClick={handleOptimize}
            disabled={completedFiles === 0}
            className="group flex-1 px-8 py-4 bg-gradient-to-r from-purple-600 via-purple-500 to-blue-600 text-white rounded-2xl hover:from-purple-700 hover:via-purple-600 hover:to-blue-700 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-3 shadow-lg hover:shadow-xl transform hover:-translate-y-1 disabled:transform-none disabled:shadow-none"
          >
            <RocketLaunchIcon className="h-6 w-6 group-hover:animate-bounce" />
            <span className="text-lg font-semibold">{isAnalyzing ? 'Analyzing...' : 'Optimize'}</span>
          </button>
          <button
            onClick={handleViewCompare}
            className="group flex-1 px-8 py-4 bg-gradient-to-r from-card to-muted/50 border-2 border-border/60 text-foreground rounded-2xl hover:border-primary/60 hover:bg-gradient-to-r hover:from-primary/5 hover:to-primary/10 transition-all duration-300 flex items-center justify-center space-x-3 shadow-md hover:shadow-lg transform hover:-translate-y-0.5"
          >
            <ScaleIcon className="h-6 w-6 group-hover:scale-110 transition-transform" />
            <span className="text-lg font-semibold">View Compare</span>
          </button>
        </div>

        {/* Upload Instructions */}
        <div className="bg-gradient-to-br from-card to-card/80 border border-border/50 rounded-2xl p-8 shadow-lg backdrop-blur-sm">
          <div className="flex items-center mb-6">
            <div className="inline-flex items-center justify-center w-10 h-10 bg-gradient-to-br from-primary/20 to-primary/10 rounded-xl mr-3">
              <DocumentIcon className="h-5 w-5 text-primary" />
            </div>
            <h3 className="text-xl font-bold text-foreground">Upload Instructions</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-4">
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-gradient-to-br from-blue-500/20 to-blue-500/10 rounded-lg flex items-center justify-center">
                  <PhotoIcon className="h-4 w-4 text-blue-500" />
                </div>
                <h4 className="text-lg font-semibold text-foreground">Best Image Quality</h4>
              </div>
              <ul className="space-y-3 text-muted-foreground">
                <li className="flex items-start space-x-2">
                  <div className="w-1.5 h-1.5 bg-blue-500 rounded-full mt-2 flex-shrink-0"></div>
                  <span>Use high-resolution screenshots (1920x1080 or higher)</span>
                </li>
                <li className="flex items-start space-x-2">
                  <div className="w-1.5 h-1.5 bg-blue-500 rounded-full mt-2 flex-shrink-0"></div>
                  <span>Ensure product images are clearly visible</span>
                </li>
                <li className="flex items-start space-x-2">
                  <div className="w-1.5 h-1.5 bg-blue-500 rounded-full mt-2 flex-shrink-0"></div>
                  <span>Include price and product details</span>
                </li>
                <li className="flex items-start space-x-2">
                  <div className="w-1.5 h-1.5 bg-blue-500 rounded-full mt-2 flex-shrink-0"></div>
                  <span>Avoid blurry or low-quality images</span>
                </li>
              </ul>
            </div>
            <div className="space-y-4">
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-gradient-to-br from-green-500/20 to-green-500/10 rounded-lg flex items-center justify-center">
                  <CheckCircleIcon className="h-4 w-4 text-green-500" />
                </div>
                <h4 className="text-lg font-semibold text-foreground">Supported Formats & Limits</h4>
              </div>
              <ul className="space-y-3 text-muted-foreground">
                <li className="flex items-start space-x-2">
                  <div className="w-1.5 h-1.5 bg-green-500 rounded-full mt-2 flex-shrink-0"></div>
                  <span>PNG, JPG, JPEG, GIF, WebP formats</span>
                </li>
                <li className="flex items-start space-x-2">
                  <div className="w-1.5 h-1.5 bg-green-500 rounded-full mt-2 flex-shrink-0"></div>
                  <span>Maximum file size: 10MB per image</span>
                </li>
                <li className="flex items-start space-x-2">
                  <div className="w-1.5 h-1.5 bg-green-500 rounded-full mt-2 flex-shrink-0"></div>
                  <span>Multiple files can be uploaded at once</span>
                </li>
                <li className="flex items-start space-x-2">
                  <div className="w-1.5 h-1.5 bg-green-500 rounded-full mt-2 flex-shrink-0"></div>
                  <span>Up to 20 images per session</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}