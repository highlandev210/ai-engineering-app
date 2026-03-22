<script lang="ts">
  import type {
    Block,
    ProseBlock,
    PartBlock,
    SectionBlock,
    ExampleBlock,
    DefinitionBlock,
    FigureBlock,
    QuestionBlock,
    CodeBlock,
    RememberBlock,
  } from '../../content/schema';
  import { getReviewedQuestion } from '../../content/answers';
  import { getLessonVisual } from '../../content/lessonExtras';
  import Prose from './Prose.svelte';
  import PartHeading from './PartHeading.svelte';
  import Section from './Section.svelte';
  import WorkedExample from './WorkedExample.svelte';
  import Definition from './Definition.svelte';
  import Figure from './Figure.svelte';
  import Question from './Question.svelte';
  import Code from './Code.svelte';
  import Remember from './Remember.svelte';

  let { block, lessonId = '', open = false, onpart }: {
    block: Block;
    lessonId?: string;
    /** Show worked examples in full, for the full page. */
    open?: boolean;
    /** Called when a recap points back to a part. */
    onpart?: (n: number) => void;
  } = $props();
</script>

{#if block.type === 'prose'}
  <Prose block={block as ProseBlock} />
{:else if block.type === 'part'}
  <PartHeading block={block as PartBlock} />
{:else if block.type === 'section'}
  <Section block={block as SectionBlock} />
{:else if block.type === 'example'}
  <WorkedExample block={block as ExampleBlock} {open} />
{:else if block.type === 'definition'}
  <Definition block={block as DefinitionBlock} />
{:else if block.type === 'figure'}
  <Figure block={block as FigureBlock} visual={getLessonVisual(lessonId, block)} />
{:else if block.type === 'question'}
  <Question block={block as QuestionBlock} {lessonId} review={getReviewedQuestion(lessonId, block)} />
{:else if block.type === 'code'}
  <Code block={block as CodeBlock} />
{:else if block.type === 'remember'}
  <Remember block={block as RememberBlock} {onpart} />
{/if}
