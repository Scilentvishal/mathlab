import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import type { VisualizationId } from '@/curriculum/schema';

/** Each visualization is code-split; only the one on screen is downloaded and mounted. */
export const VISUALIZATIONS: Record<VisualizationId, LazyExoticComponent<ComponentType>> = {
  pythagoras: lazy(() => import('./PythagorasViz')),
  quadratic: lazy(() => import('./QuadraticViz')),
  'unit-circle': lazy(() => import('./UnitCircleViz')),
  calculus: lazy(() => import('./CalculusViz')),
  'probability-sim': lazy(() => import('./ProbabilitySimViz')),
  bayes: lazy(() => import('./BayesViz')),
  statistics: lazy(() => import('./StatisticsViz')),
  sequences: lazy(() => import('./SequencesViz')),
};

export const VISUALIZATION_TITLES: Record<VisualizationId, string> = {
  pythagoras: 'Pythagoras: squares on the sides',
  quadratic: 'Quadratic graph explorer',
  'unit-circle': 'Unit circle and waves',
  calculus: 'Tangent, secant and area',
  'probability-sim': 'Probability experiments',
  bayes: "Bayes' theorem: natural frequencies",
  statistics: 'Data and statistics',
  sequences: 'AP / GP explorer',
};
