
import { z } from "zod";

const requirementFields = {
  title: z.string().trim().min(3).max(150),

  listingType: z.enum(["buy", "rent"]),

  category: z.enum([
    "residential",
    "commercial",
    "land_plots",
  ]),

  city: z.string().trim().min(2).max(100),

  locality: z.string().trim().max(100).optional(),

  minBudgetPaise: z.number().int().nonnegative().safe(),

  maxBudgetPaise: z.number().int().positive().safe(),

  minAreaSqFt: z.number().positive().safe(),

  maxAreaSqFt: z.number().positive().safe(),

  bedrooms: z.number().int().min(1).max(20).optional(),
};

export const createRequirementSchema = z
  .object(requirementFields)
  .refine((data) => data.minBudgetPaise <= data.maxBudgetPaise, {
    message: "Minimum budget cannot exceed maximum budget.",
    path: ["minBudgetPaise"],
  })
  .refine((data) => data.minAreaSqFt <= data.maxAreaSqFt, {
    message: "Minimum area cannot exceed maximum area.",
    path: ["minAreaSqFt"],
  });

export const updateRequirementSchema = z
  .object(requirementFields)
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required for update.",
  })
  .refine(
    (data) =>
      data.minBudgetPaise === undefined ||
      data.maxBudgetPaise === undefined ||
      data.minBudgetPaise <= data.maxBudgetPaise,
    {
      message: "Minimum budget cannot exceed maximum budget.",
      path: ["minBudgetPaise"],
    }
  )
  .refine(
    (data) =>
      data.minAreaSqFt === undefined ||
      data.maxAreaSqFt === undefined ||
      data.minAreaSqFt <= data.maxAreaSqFt,
    {
      message: "Minimum area cannot exceed maximum area.",
      path: ["minAreaSqFt"],
    }
  );

export type CreateRequirementInput = z.infer<
  typeof createRequirementSchema
>;

export type UpdateRequirementInput = z.infer<
  typeof updateRequirementSchema
>;
