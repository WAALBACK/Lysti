'use client';

import { UploadedFile } from '@/types/ocr';

// Re-export for compatibility
export type { UploadedFile };

interface FileUploadProps {
  onFilesSelected: (files: File[]) => void;
  onFileRemove: (fileId: string) => void;
  uploadedFiles: UploadedFile[];
  maxFiles?: number;
  maxFileSize?: number; // in MB
  className?: string;
}

export function FileUpload({
  onFilesSelected,
  onFileRemove,
  uploadedFiles,
  maxFiles = 10,
  maxFileSize = 15,
  className = ''
}: FileUploadProps) {
  // Simple component that creates DOM elements directly
  const createUploadArea = () => {
    const container = document.createElement('div');
    container.className = className;
    
    const uploadArea = document.createElement('div');
    uploadArea.className = 'relative border-2 border-dashed rounded-lg p-6 transition-colors border-gray-300 hover:border-gray-400';
    
    const input = document.createElement('input');
    input.type = 'file';
    input.multiple = true;
    input.accept = 'image/*';
    input.className = 'absolute inset-0 w-full h-full opacity-0 cursor-pointer';
    input.addEventListener('change', (e: any) => {
      if (e.target?.files && e.target.files.length > 0) {
        const fileList = e.target.files;
        const files: File[] = [];
        for (let i = 0; i < fileList.length; i++) {
          files.push(fileList[i]);
        }
        onFilesSelected(files);
      }
    });
    
    const content = document.createElement('div');
    content.className = 'text-center';
 
    // Create elements safely to prevent XSS
    const iconDiv = document.createElement('div');
    iconDiv.className = 'mx-auto h-12 w-12 text-gray-400 mb-4';
    iconDiv.innerHTML = `
      <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
      </svg>
    `;
 
    const textDiv = document.createElement('div');
    textDiv.className = 'text-sm text-gray-600';
 
    const uploadButton = document.createElement('button');
    uploadButton.type = 'button';
    uploadButton.className = 'font-medium text-blue-600 hover:text-blue-500';
    uploadButton.textContent = 'Upload files';
 
    const orSpan = document.createElement('span');
    orSpan.textContent = ' or drag and drop';
 
    textDiv.appendChild(uploadButton);
    textDiv.appendChild(orSpan);
 
    const fileTypesP = document.createElement('p');
    fileTypesP.className = 'text-xs text-gray-500 mt-1';
    fileTypesP.textContent = `PNG, JPG, JPEG up to ${maxFileSize}MB (max ${maxFiles} files)`;
 
    content.appendChild(iconDiv);
    content.appendChild(textDiv);
    content.appendChild(fileTypesP);
    
    uploadArea.appendChild(input);
    uploadArea.appendChild(content);
    container.appendChild(uploadArea);
    
    return container;
  };

  // For now, return null and let the parent handle the UI
  // This avoids all the React/JSX compilation issues
  return null;
}

// Helper function to create file upload UI programmatically
export function createFileUploadElement(props: FileUploadProps): HTMLElement {
  const container = document.createElement('div');
  container.className = props.className || '';
  
  const uploadArea = document.createElement('div');
  uploadArea.className = 'relative border-2 border-dashed rounded-lg p-6 transition-colors border-gray-300 hover:border-gray-400';
  
  const input = document.createElement('input');
  input.type = 'file';
  input.multiple = true;
  input.accept = 'image/*';
  input.className = 'absolute inset-0 w-full h-full opacity-0 cursor-pointer';
  
  input.addEventListener('change', (e: any) => {
    if (e.target?.files && e.target.files.length > 0) {
      const fileList = e.target.files;
      const files: File[] = [];
      for (let i = 0; i < fileList.length; i++) {
        files.push(fileList[i]);
      }
      props.onFilesSelected(files);
    }
  });
  
  const content = document.createElement('div');
  content.className = 'text-center';

  // Create elements safely to prevent XSS
  const iconDiv = document.createElement('div');
  iconDiv.className = 'mx-auto h-12 w-12 text-gray-400 mb-4';
  iconDiv.innerHTML = `
    <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
    </svg>
  `;

  const textDiv = document.createElement('div');
  textDiv.className = 'text-sm text-gray-600';

  const uploadButton = document.createElement('button');
  uploadButton.type = 'button';
  uploadButton.className = 'font-medium text-blue-600 hover:text-blue-500';
  uploadButton.textContent = 'Upload files';

  const orSpan = document.createElement('span');
  orSpan.textContent = ' or drag and drop';

  textDiv.appendChild(uploadButton);
  textDiv.appendChild(orSpan);

  const fileTypesP = document.createElement('p');
  fileTypesP.className = 'text-xs text-gray-500 mt-1';
  fileTypesP.textContent = `PNG, JPG, JPEG up to ${props.maxFileSize || 15}MB (max ${props.maxFiles || 10} files)`;

  content.appendChild(iconDiv);
  content.appendChild(textDiv);
  content.appendChild(fileTypesP);
  
  uploadArea.appendChild(input);
  uploadArea.appendChild(content);
  container.appendChild(uploadArea);
  
  return container;
}