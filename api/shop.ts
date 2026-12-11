import type {Request, Response} from 'express';
import {createAppServer} from '../server.ts';
const app = createAppServer(true);
export default async function shop(req: Request, res: Response) {
  const url = new URL(req.url, 'http://localhost');
  const route = url.searchParams.get('route');
  if (route) req.url = '/api/' + route;
  return (await app)(req, res);
}
