/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type Screen = 'home' | 'map' | 'report' | 'profile' | 'community';
export type Theme = 'light' | 'dark';

export interface UserProfile {
  userId: string;
  displayName: string;
  phoneNumber?: string;
  role: 'user' | 'health_worker';
  verified: boolean;
  homeArea?: string;
  photoURL?: string;
}

export interface WaterReport {
  id: string;
  userId: string;
  userName?: string;
  location: {
    lat: number;
    lng: number;
    address?: string;
  };
  issueType: 'smell' | 'color' | 'illness' | 'other';
  status: 'pending' | 'review' | 'resolved';
  description?: string;
  evidence?: string;
  createdAt: number;
}

export interface CommunityPost {
  id: string;
  authorId: string;
  authorName: string;
  title: string;
  content: string;
  likes: number;
  createdAt: number;
}

export interface UserFeedback {
  id: string;
  userId: string;
  rating: number;
  text: string;
  createdAt: number;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'info' | 'alert' | 'success';
  read: boolean;
  createdAt: number;
}
