<script lang="ts">
  import { onMount } from 'svelte';
  import { replace, router } from 'svelte-spa-router';

  // Pages from before the route map lead to what replaced them.
  onMount(() => {
    const to = router.location === '/paths' ? '/' : '/lessons';
    const q = new URLSearchParams(router.querystring).get('q');
    replace(q ? `${to}?${new URLSearchParams({ q })}` : to);
  });
</script>
