import type { Variants } from "motion/react";
import {
  TRANSITION_MICRO,
  TRANSITION_PAGE,
  TRANSITION_SHORT,
} from "./transitions";

export const pageEnterVariants: Variants = {
  initial: { opacity: 0.94, y: 6 },
  animate: {
    opacity: 1,
    y: 0,
    transition: TRANSITION_PAGE,
  },
};

export const feedListVariants: Variants = {
  initial: {},
  animate: {
    transition: {
      staggerChildren: 0.03,
    },
  },
};

export const postItemVariants: Variants = {
  initial: { opacity: 0, y: -6 },
  animate: {
    opacity: 1,
    y: 0,
    transition: TRANSITION_SHORT,
  },
  exit: {
    opacity: 0,
    y: 4,
    transition: TRANSITION_MICRO,
  },
};

export const panelRevealVariants: Variants = {
  initial: { opacity: 0, y: 4 },
  animate: {
    opacity: 1,
    y: 0,
    transition: TRANSITION_SHORT,
  },
  exit: {
    opacity: 0,
    y: 2,
    transition: TRANSITION_MICRO,
  },
};

export const statusNoticeVariants: Variants = {
  initial: { opacity: 0, y: -4 },
  animate: {
    opacity: 1,
    y: 0,
    transition: TRANSITION_MICRO,
  },
  exit: {
    opacity: 0,
    y: -2,
    transition: TRANSITION_MICRO,
  },
};
