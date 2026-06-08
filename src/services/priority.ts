import type { Project, PriorityInput } from '../types';

/**
 * Priority scoring formula:
 * priority_score = (revenue_potential × 3) / (time_to_revenue × difficulty × 2)
 * 
 * Higher score = higher priority
 * - revenue_potential: 1-10 (estimated earnings potential)
 * - time_to_revenue: days until money
 * - difficulty: 1-10 (effort required)
 */
export function calculatePriorityScore(input: PriorityInput): number {
  const { revenue_potential, time_to_revenue, difficulty } = input;
  
  if (time_to_revenue <= 0) return 999; // Immediate revenue = top priority
  if (difficulty <= 0) return 0;
  
  const score = (revenue_potential * 3) / (time_to_revenue * (difficulty * 2));
  return Math.round(score * 100) / 100;
}

export function updateProjectPriorityScore(project: Project): number {
  return calculatePriorityScore({
    revenue_potential: project.revenue_potential,
    time_to_revenue: project.time_to_revenue,
    difficulty: project.difficulty,
  });
}

export function sortByPriority<T extends { priority_score: number; deadline?: string }>(
  items: T[]
): T[] {
  return [...items].sort((a, b) => {
    // First by priority score
    if (b.priority_score !== a.priority_score) {
      return b.priority_score - a.priority_score;
    }
    // Then by deadline (sooner = higher)
    if (a.deadline && b.deadline) {
      return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
    }
    if (a.deadline) return -1;
    if (b.deadline) return 1;
    return 0;
  });
}

export function getFinancialOpportunities(projects: Project[]): Project[] {
  return sortByPriority(
    projects.filter(p => p.status === 'active' && p.revenue_potential > 0)
  ).slice(0, 5);
}

export function getQuickWins(projects: Project[]): Project[] {
  return sortByPriority(
    projects.filter(p => p.status === 'active' && p.time_to_revenue <= 7 && p.difficulty <= 5)
  );
}

export function getRisks(projects: Project[]): Array<{ project: Project; risk: string }> {
  const risks: Array<{ project: Project; risk: string }> = [];
  
  for (const project of projects) {
    if (project.status !== 'active') continue;
    
    if (project.deadline) {
      const daysUntil = Math.ceil(
        (new Date(project.deadline).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
      );
      if (daysUntil <= 3 && daysUntil >= 0) {
        risks.push({ project, risk: `Termín za ${daysUntil} dní` });
      } else if (daysUntil < 0) {
        risks.push({ project, risk: `Termín prošel před ${Math.abs(daysUntil)} dny` });
      }
    }
    
    if (!project.next_action) {
      risks.push({ project, risk: 'Chybí další krok - projekt stagnuje' });
    }
    
    if (project.priority_score < 0.1 && project.revenue_potential > 5) {
      risks.push({ project, risk: 'Vysoký výnosový potenciál, ale nízká priorita - špatné nastavení' });
    }
  }
  
  return risks;
}
