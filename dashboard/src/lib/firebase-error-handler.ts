import { FirebaseError } from 'firebase/app'

export class FirebaseErrorHandler {
  static handleAuthError(error: FirebaseError): string {
    switch (error.code) {
      case 'auth/user-not-found':
      case 'auth/wrong-password':
        return 'Invalid email or password'
      case 'auth/email-already-in-use':
        return 'Email is already registered'
      case 'auth/weak-password':
        return 'Password should be at least 6 characters'
      case 'auth/network-request-failed':
        return 'Network error. Please check your connection'
      case 'auth/too-many-requests':
        return 'Too many failed attempts. Please try again later'
      case 'auth/user-disabled':
        return 'This account has been disabled'
      case 'auth/operation-not-allowed':
        return 'This sign-in method is not enabled'
      case 'auth/invalid-email':
        return 'Invalid email address'
      default:
        return 'Authentication failed. Please try again'
    }
  }

  static handleFirestoreError(error: FirebaseError): string {
    switch (error.code) {
      case 'permission-denied':
        return 'You do not have permission to access this data'
      case 'not-found':
        return 'Requested data not found'
      case 'already-exists':
        return 'Data already exists'
      case 'resource-exhausted':
        return 'Too many requests. Please try again later'
      case 'failed-precondition':
        return 'Operation failed due to current state'
      case 'aborted':
        return 'Operation was aborted'
      case 'out-of-range':
        return 'Query parameter is out of range'
      case 'unimplemented':
        return 'Operation is not implemented'
      case 'internal':
        return 'Internal error occurred'
      case 'unavailable':
        return 'Service temporarily unavailable'
      case 'data-loss':
        return 'Data loss occurred'
      case 'unauthenticated':
        return 'Authentication required'
      default:
        return 'Database operation failed. Please try again'
    }
  }

  static handleStorageError(error: FirebaseError): string {
    switch (error.code) {
      case 'storage/object-not-found':
        return 'File not found'
      case 'storage/bucket-not-found':
        return 'Storage bucket not found'
      case 'storage/project-not-found':
        return 'Project not found'
      case 'storage/quota-exceeded':
        return 'Storage quota exceeded'
      case 'storage/unauthenticated':
        return 'Authentication required for storage access'
      case 'storage/unauthorized':
        return 'You do not have permission to access this file'
      case 'storage/retry-limit-exceeded':
        return 'Maximum retry attempts exceeded'
      case 'storage/invalid-checksum':
        return 'File checksum mismatch'
      case 'storage/canceled':
        return 'Upload was canceled'
      case 'storage/invalid-event-name':
        return 'Invalid event name'
      case 'storage/invalid-url':
        return 'Invalid URL'
      case 'storage/invalid-argument':
        return 'Invalid argument'
      case 'storage/no-default-bucket':
        return 'No default bucket configured'
      case 'storage/cannot-slice-blob':
        return 'Cannot slice blob'
      case 'storage/server-file-wrong-size':
        return 'Server file size mismatch'
      default:
        return 'File operation failed. Please try again'
    }
  }

  static handleFunctionsError(error: FirebaseError): string {
    switch (error.code) {
      case 'functions/cancelled':
        return 'Operation was cancelled'
      case 'functions/unknown':
        return 'Unknown error occurred'
      case 'functions/invalid-argument':
        return 'Invalid argument provided'
      case 'functions/deadline-exceeded':
        return 'Operation deadline exceeded'
      case 'functions/not-found':
        return 'Function not found'
      case 'functions/already-exists':
        return 'Function already exists'
      case 'functions/permission-denied':
        return 'Permission denied'
      case 'functions/resource-exhausted':
        return 'Resource exhausted'
      case 'functions/failed-precondition':
        return 'Failed precondition'
      case 'functions/aborted':
        return 'Operation aborted'
      case 'functions/out-of-range':
        return 'Out of range'
      case 'functions/unimplemented':
        return 'Function not implemented'
      case 'functions/internal':
        return 'Internal error'
      case 'functions/unavailable':
        return 'Service unavailable'
      case 'functions/data-loss':
        return 'Data loss'
      case 'functions/unauthenticated':
        return 'Authentication required'
      default:
        return 'Function execution failed. Please try again'
    }
  }

  static getErrorMessage(error: any): string {
    if (error instanceof FirebaseError) {
      if (error.code.startsWith('auth/')) {
        return this.handleAuthError(error)
      } else if (error.code.startsWith('firestore/') || error.code.startsWith('permission-')) {
        return this.handleFirestoreError(error)
      } else if (error.code.startsWith('storage/')) {
        return this.handleStorageError(error)
      } else if (error.code.startsWith('functions/')) {
        return this.handleFunctionsError(error)
      }
    }

    // Handle generic errors
    if (error?.message) {
      return error.message
    }

    return 'An unexpected error occurred'
  }
}