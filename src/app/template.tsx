"use client";

import type { ReactNode } from "react";
import { motion } from "motion/react";
import { TRANSITION_PAGE } from "@/motion/transitions";
import { pageEnterVariants } from "@/motion/variants";

interface TemplateProps {
  children: ReactNode;
}

export default function Template({ children }: TemplateProps) {
  return (
    <motion.div
      variants={pageEnterVariants}
      initial="initial"
      animate="animate"
      transition={TRANSITION_PAGE}
    >
      {children}
    </motion.div>
  );
}
