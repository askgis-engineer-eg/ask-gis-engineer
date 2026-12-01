import type { Bi } from '../i18n';
export type Level = 'beginner' | 'intermediate' | 'advanced';
export interface Category { id: string; title: Bi; icon: string; order: number; published: boolean }
export interface Course { id: string; categoryId: string; title: Bi; description: Bi; level: Level; premium: boolean; order: number; published: boolean; imageUrl?: string }
export interface Lesson {
  id: string; courseId: string; title: Bi; description: Bi; steps: Bi[]; imageUrls: string[]; videoUrl?: string;
  level: Level; minutes: number; related: string[]; premium: boolean; order: number; published: boolean; reference?: string;
}
export interface Project {
  id: string; title: Bi; description: Bi; requiredData: Bi; objectives: Bi[]; steps: Bi[]; expected: Bi; level: Level; premium: boolean; order: number; published: boolean;
}
