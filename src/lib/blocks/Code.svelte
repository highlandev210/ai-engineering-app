<script lang="ts">
  import type { CodeBlock } from '../../content/schema';
  let { block }: { block: CodeBlock } = $props();

  const languageNames: Record<string, string> = {
    python: 'Python', sql: 'SQL', bash: 'Bash', shell: 'Shell',
    terminal: 'Terminal transcript', javascript: 'JavaScript', typescript: 'TypeScript',
    json: 'JSON', yaml: 'YAML',
  };
  const language = $derived(block.lang ? languageNames[block.lang] ?? block.lang : 'Code');
  let snippet: HTMLPreElement;
  const text = $derived(block.text);
  const excerpt = $derived(!!block.excerpt);
  const copyLabel = $derived(excerpt ? 'Copy excerpt' : block.lang === 'terminal' ? 'Copy transcript' : 'Copy code');
  let wrap = $state(false);
  let message = $state('');

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      message = 'Copied';
    } catch {
      message = 'Select the text to copy it';
    }
  }

</script>

<div class="code-block">
  {#if block.title}<p class="code-title">{block.title}</p>{/if}
  <div class="code-frame">
    <div class="toolbar">
      <div class="labels">
        <strong>{language}</strong>
        {#if excerpt}<span class="excerpt">Archive excerpt</span>{/if}
      </div>
      <div class="code-actions">
        <button type="button" aria-pressed={wrap} onclick={() => (wrap = !wrap)}>Wrap lines</button>
        <button type="button" onclick={copy}>{copyLabel}</button>
      </div>
    </div>
    <!-- svelte-ignore a11y_no_noninteractive_tabindex (Keyboard users must be able to scroll the snippet.) -->
    <pre bind:this={snippet} class:wrap tabindex="0" aria-label={block.title ?? language}><code>{text}</code></pre>
  </div>
  <p class="copy-message" role="status">{message}</p>
  {#if excerpt}
    <div class="excerpt-note">
      <span>This snippet ends where the archive cuts off.</span>
    </div>
  {/if}
</div>

<style>
  .code-block { min-width: 0; margin-top: 28px; }
  .code-title { margin: 0 0 8px; font-weight: 700; line-height: 1.4; }
  .code-frame { overflow: hidden; border-radius: 4px; background: var(--ink); color: var(--paper); }
  .toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0 14px;
    padding: 4px 8px 2px 16px;
    border-bottom: 1px solid #52668a;
  }
  .labels, .code-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 6px; }
  .labels { gap: 2px 12px; padding-top: 3px; font-size: 16px; }
  .excerpt { color: #c9d4e4; font-size: 15px; }
  button {
    min-height: 44px;
    padding: 5px 8px 2px;
    border: 0;
    border-radius: 4px;
    background: transparent;
    color: var(--paper);
    font: 600 15px/1.2 var(--font-body);
    cursor: pointer;
  }
  .code-actions button[aria-pressed='true'] { background: var(--paper); color: var(--ink); }
  .code-actions button:focus-visible, pre:focus-visible { outline-color: var(--here); outline-offset: -3px; }
  pre {
    max-width: 100%;
    min-width: 0;
    margin: 0;
    padding: 16px 16px 18px;
    overflow-x: auto;
    tab-size: 4;
    font: 400 14px/1.65 var(--font-mono);
    white-space: pre;
    overflow-wrap: normal;
  }
  code { font: inherit; }
  pre.wrap { white-space: pre-wrap; overflow-wrap: anywhere; }
  .copy-message, .excerpt-note { margin: 7px 0 0; color: var(--quiet); font-size: 16px; }
  .copy-message:empty { margin: 0; }
  @media (hover: hover) and (pointer: fine) {
    .code-actions button[aria-pressed='false']:hover, .code-actions button:not([aria-pressed]):hover { text-decoration: underline; }
  }
</style>
