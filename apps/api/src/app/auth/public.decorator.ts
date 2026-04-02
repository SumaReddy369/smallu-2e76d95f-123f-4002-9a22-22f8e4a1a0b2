import { SetMetadata } from '@nestjs/common';

/** Marks routes excluded from JWT authentication (e.g. login). */
export const IS_PUBLIC_KEY = 'smallu:isPublic';

export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
