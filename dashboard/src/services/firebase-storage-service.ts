import {
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject,
  listAll,
  getMetadata,
  updateMetadata
} from 'firebase/storage'
import { storage } from '@/lib/firebase-auth'
import { FirebaseErrorHandler } from '@/lib/firebase-error-handler'

export interface UploadResult {
  url: string
  path: string
  size: number
  contentType: string
}

export interface StorageOptions {
  contentType?: string
  customMetadata?: Record<string, string>
}

export class FirebaseStorageService {
  /**
   * Upload a file to Firebase Storage
   */
  async uploadFile(
    userId: string,
    file: File,
    path: string,
    options: StorageOptions = {}
  ): Promise<UploadResult> {
    try {
      const storageRef = ref(storage, `users/${userId}/${path}`)

      // Set metadata
      const metadata = {
        contentType: options.contentType || file.type,
        customMetadata: {
          uploadedBy: userId,
          originalName: file.name,
          ...options.customMetadata
        }
      }

      // Upload file
      const snapshot = await uploadBytes(storageRef, file, metadata)

      // Get download URL
      const url = await getDownloadURL(snapshot.ref)

      return {
        url,
        path: snapshot.ref.fullPath,
        size: snapshot.metadata.size || file.size,
        contentType: snapshot.metadata.contentType || file.type
      }
    } catch (error) {
      throw new Error(FirebaseErrorHandler.getErrorMessage(error))
    }
  }

  /**
   * Upload screenshot for OCR processing
   */
  async uploadScreenshot(userId: string, file: File): Promise<UploadResult> {
    const timestamp = Date.now()
    const fileName = `ocr/screenshot_${timestamp}_${file.name}`
    return this.uploadFile(userId, file, fileName, {
      contentType: file.type,
      customMetadata: {
        purpose: 'ocr_processing',
        uploadedAt: new Date().toISOString()
      }
    })
  }

  /**
   * Upload competitor analysis screenshot
   */
  async uploadCompetitorScreenshot(userId: string, file: File): Promise<UploadResult> {
    const timestamp = Date.now()
    const fileName = `screenshots/competitor_${timestamp}_${file.name}`
    return this.uploadFile(userId, file, fileName, {
      contentType: file.type,
      customMetadata: {
        purpose: 'competitor_analysis',
        uploadedAt: new Date().toISOString()
      }
    })
  }

  /**
   * Upload export file (PDF/Excel)
   */
  async uploadExportFile(userId: string, file: File, exportType: 'pdf' | 'excel'): Promise<UploadResult> {
    const timestamp = Date.now()
    const extension = exportType === 'pdf' ? 'pdf' : 'xlsx'
    const fileName = `exports/report_${timestamp}.${extension}`

    const contentType = exportType === 'pdf'
      ? 'application/pdf'
      : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

    return this.uploadFile(userId, file, fileName, {
      contentType,
      customMetadata: {
        purpose: 'export',
        exportType,
        uploadedAt: new Date().toISOString()
      }
    })
  }

  /**
   * Get download URL for a file
   */
  async getDownloadURL(path: string): Promise<string> {
    try {
      const storageRef = ref(storage, path)
      return await getDownloadURL(storageRef)
    } catch (error) {
      throw new Error(FirebaseErrorHandler.getErrorMessage(error))
    }
  }

  /**
   * Delete a file from storage
   */
  async deleteFile(path: string): Promise<void> {
    try {
      const storageRef = ref(storage, path)
      await deleteObject(storageRef)
    } catch (error) {
      throw new Error(FirebaseErrorHandler.getErrorMessage(error))
    }
  }

  /**
   * List all files in a user's directory
   */
  async listUserFiles(userId: string, directory?: string): Promise<Array<{
    name: string
    path: string
    size: number
    contentType: string
    updated: string
    url: string
  }>> {
    try {
      const listPath = directory ? `users/${userId}/${directory}` : `users/${userId}`
      const listRef = ref(storage, listPath)
      const result = await listAll(listRef)

      const files = await Promise.all(
        result.items.map(async (itemRef) => {
          const metadata = await getMetadata(itemRef)
          const url = await getDownloadURL(itemRef)

          return {
            name: itemRef.name,
            path: itemRef.fullPath,
            size: metadata.size,
            contentType: metadata.contentType || '',
            updated: metadata.updated,
            url
          }
        })
      )

      return files
    } catch (error) {
      throw new Error(FirebaseErrorHandler.getErrorMessage(error))
    }
  }

  /**
   * Get file metadata
   */
  async getFileMetadata(path: string): Promise<any> {
    try {
      const storageRef = ref(storage, path)
      return await getMetadata(storageRef)
    } catch (error) {
      throw new Error(FirebaseErrorHandler.getErrorMessage(error))
    }
  }

  /**
   * Update file metadata
   */
  async updateFileMetadata(path: string, metadata: Record<string, string>): Promise<void> {
    try {
      const storageRef = ref(storage, path)
      await updateMetadata(storageRef, {
        customMetadata: metadata
      })
    } catch (error) {
      throw new Error(FirebaseErrorHandler.getErrorMessage(error))
    }
  }

  /**
   * Clean up expired files (helper for cloud functions)
   */
  async cleanupExpiredFiles(userId: string, maxAgeDays: number = 30): Promise<void> {
    try {
      const cutoffDate = new Date()
      cutoffDate.setDate(cutoffDate.getDate() - maxAgeDays)

      const files = await this.listUserFiles(userId)

      const expiredFiles = files.filter(file => {
        const fileDate = new Date(file.updated)
        return fileDate < cutoffDate
      })

      await Promise.all(
        expiredFiles.map(file => this.deleteFile(file.path))
      )

      console.log(`Cleaned up ${expiredFiles.length} expired files for user ${userId}`)
    } catch (error) {
      console.error('Error cleaning up expired files:', error)
    }
  }

  /**
   * Validate file before upload
   */
  validateFile(file: File, options: {
    maxSize?: number // in bytes
    allowedTypes?: string[]
    allowedExtensions?: string[]
  } = {}): { valid: boolean; error?: string } {
    const { maxSize, allowedTypes, allowedExtensions } = options

    // Check file size
    if (maxSize && file.size > maxSize) {
      return {
        valid: false,
        error: `File size exceeds maximum allowed size of ${Math.round(maxSize / 1024 / 1024)}MB`
      }
    }

    // Check file type
    if (allowedTypes && !allowedTypes.includes(file.type)) {
      return {
        valid: false,
        error: `File type ${file.type} is not allowed. Allowed types: ${allowedTypes.join(', ')}`
      }
    }

    // Check file extension
    if (allowedExtensions) {
      const extension = file.name.split('.').pop()?.toLowerCase()
      if (!extension || !allowedExtensions.includes(extension)) {
        return {
          valid: false,
          error: `File extension is not allowed. Allowed extensions: ${allowedExtensions.join(', ')}`
        }
      }
    }

    return { valid: true }
  }
}