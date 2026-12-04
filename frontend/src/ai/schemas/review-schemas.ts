/**
 * @fileOverview Zod schemas for the save review flow.
 *
 * - SaveReviewInputSchema - The Zod schema for the input of the saveReview flow.
 * - SaveReviewInput - The TS type for the input of the saveReview flow.
 */
import { z } from 'zod';

export const SaveReviewInputSchema = z.object({
  sku: z.string().describe('The SKU that was reviewed.'),
  status: z.enum(['Approved', 'Rejected']).describe('The outcome of the review.'),
  comment: z
    .string()
    .describe(
      'The detailed comment/logic provided by the analyst for the decision.'
    ),
  manualForecasts: z.array(z.number()).optional().describe('The manually entered forecast figures for each month if the original was rejected.'),
  calculationLogic: z.string().optional().describe('The logic behind the manual forecast calculation.'),
});
export type SaveReviewInput = z.infer<typeof SaveReviewInputSchema>;

// Export schema for server-side validation
export const saveReviewSchema = SaveReviewInputSchema;
