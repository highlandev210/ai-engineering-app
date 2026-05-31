import type { RouteDefinition } from 'svelte-spa-router';
import Home from './routes/Home.svelte';
import AllLessons from './routes/AllLessons.svelte';
import Module from './routes/Module.svelte';
import Lesson from './routes/Lesson.svelte';
import PythonFirst from './routes/PythonFirst.svelte';
import Redirect from './routes/Redirect.svelte';
import NotFound from './routes/NotFound.svelte';

// Order matters: literal routes first.
export const routes: RouteDefinition = {
  '/': Home,
  '/lessons': AllLessons,
  '/python': PythonFirst,
  '/paths': Redirect,
  '/library': Redirect,
  '/search': Redirect,
  '/ai': Redirect,
  '/:collection/:module': Module,
  '/:collection/:module/:lesson': Lesson,
  '*': NotFound,
};
