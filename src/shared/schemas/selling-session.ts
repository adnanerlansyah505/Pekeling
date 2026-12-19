import { z } from 'zod';

const latitudeSchema = z.coerce
  .number({ invalid_type_error: 'Latitude tidak valid.' })
  .min(-90)
  .max(90);

const longitudeSchema = z.coerce
  .number({ invalid_type_error: 'Longitude tidak valid.' })
  .min(-180)
  .max(180);

const accuracySchema = z.coerce
  .number({ invalid_type_error: 'Akurasi tidak valid.' })
  .positive('Akurasi tidak valid.')
  .max(50000)
  .optional()
  .nullable();

const radiusSchema = z.coerce
  .number({ invalid_type_error: 'Radius area tidak valid.' })
  .int('Radius area harus bilangan bulat.')
  .refine((v) => [100, 250, 500].includes(v), 'Radius area tidak valid.');

const landmarkSchema = z
  .string()
  .trim()
  .max(120, 'Patokan maksimal 120 karakter.')
  .optional()
  .transform((v) => (v ? v : undefined));

export const startSellingSessionSchema = z.object({
  latitude: latitudeSchema,
  longitude: longitudeSchema,
  deviceLatitude: latitudeSchema,
  deviceLongitude: longitudeSchema,
  accuracyM: accuracySchema,
  areaRadiusM: radiusSchema.default(250),
  landmark: landmarkSchema,
});

const speedSchema = z.coerce
  .number({ invalid_type_error: 'Kecepatan tidak valid.' })
  .min(0)
  .max(120)
  .optional()
  .nullable();

export const pingSellingSessionSchema = z.object({
  latitude: latitudeSchema,
  longitude: longitudeSchema,
  accuracyM: accuracySchema,
  batteryLevel: z.coerce.number().int().min(0).max(100).optional().nullable(),
  speedMps: speedSchema,
});

export const followSellingSessionSchema = z.object({
  latitude: latitudeSchema,
  longitude: longitudeSchema,
  accuracyM: accuracySchema,
  speedMps: speedSchema,
});

export const moveSellingSessionSchema = z.object({
  latitude: latitudeSchema,
  longitude: longitudeSchema,
  deviceLatitude: latitudeSchema,
  deviceLongitude: longitudeSchema,
  accuracyM: accuracySchema,
  areaRadiusM: radiusSchema,
  landmark: landmarkSchema,
});

export type StartSellingSessionInput = z.infer<typeof startSellingSessionSchema>;
export type PingSellingSessionInput = z.infer<typeof pingSellingSessionSchema>;
export type MoveSellingSessionInput = z.infer<typeof moveSellingSessionSchema>;
export type FollowSellingSessionInput = z.infer<typeof followSellingSessionSchema>;
