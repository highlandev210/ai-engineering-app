import { render, screen } from '@testing-library/svelte';
import { describe, it, expect } from 'vitest';
import App from './App.svelte';

describe('App', () => {
  it('renders the app shell with the product name', () => {
    render(App);
    expect(screen.getByText(/AI Engineering/i)).toBeInTheDocument();
  });
});
