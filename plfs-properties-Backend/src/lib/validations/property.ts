
import { z } from "zod";

export const createPropertySchema = z.object({
  title: z.string().trim().min(5).max(150),

  description: z.string().trim().min(20).max(5000),

  propertyType: z.enum([
    "residential",
    "commercial",
    "Land",
    "Plot",
  ]),

  listingType: z.enum(["buy", "rent"]),

  pricePaise: z.number().int().positive().safe(),

  depositPaise: z.number().int().nonnegative().safe().optional(),

  locality: z.string().trim().min(2).max(100),

  city: z.string().trim().min(2).max(100),

  state: z.string().trim().min(2).max(100),

  pincode: z.string().regex(/^[1-9][0-9]{5}$/),

  areaSqFt: z.number().positive().finite(),

  bedrooms: z.number().int().nonnegative().optional(),

  bathrooms: z.number().int().nonnegative().optional(),

  imageUrls: z.array(z.string().url()).max(20).default([]),

  agent: z.string().regex(/^[a-f\d]{24}$/i, "Invalid agent ID"),

  status: z.enum(["draft", "published"]).default("draft"),
});

export type CreatePropertyInput = z.infer<
  typeof createPropertySchema
>;


export const updatePropertySchema = createPropertySchema
  .extend({
    status: z.enum(["draft", "published", "archived"]).optional(),
  })
  .partial()
  .refine(
    (data) => Object.keys(data).length > 0,
    {
      message: "At least one property field is required.",
    }
  );

export type UpdatePropertyInput = z.infer<
  typeof updatePropertySchema
>;
