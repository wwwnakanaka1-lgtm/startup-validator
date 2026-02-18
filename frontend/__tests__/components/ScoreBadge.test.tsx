import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { ScoreBadge } from '@/components/ScoreBadge';

describe('ScoreBadge', () => {
  it('renders green for score 8-10', () => {
    const { container } = render(<ScoreBadge score={8.5} />);
    const badge = container.firstElementChild as HTMLElement;

    expect(badge).toBeInTheDocument();
    expect(badge.textContent).toContain('8.5');
    // Green variant: check for green-related class (bg-green, text-green, etc.)
    const classStr = badge.className;
    expect(classStr).toMatch(/green/i);
  });

  it('renders green for score exactly 8', () => {
    const { container } = render(<ScoreBadge score={8.0} />);
    const badge = container.firstElementChild as HTMLElement;

    expect(badge).toBeInTheDocument();
    expect(badge.className).toMatch(/green/i);
  });

  it('renders green for score exactly 10', () => {
    const { container } = render(<ScoreBadge score={10.0} />);
    const badge = container.firstElementChild as HTMLElement;

    expect(badge).toBeInTheDocument();
    expect(badge.className).toMatch(/green/i);
  });

  it('renders amber/yellow for score 5-7.9', () => {
    const { container } = render(<ScoreBadge score={6.5} />);
    const badge = container.firstElementChild as HTMLElement;

    expect(badge).toBeInTheDocument();
    expect(badge.textContent).toContain('6.5');
    const classStr = badge.className;
    // Amber or yellow variant
    expect(classStr).toMatch(/amber|yellow|orange/i);
  });

  it('renders amber/yellow for score exactly 5', () => {
    const { container } = render(<ScoreBadge score={5.0} />);
    const badge = container.firstElementChild as HTMLElement;

    expect(badge).toBeInTheDocument();
    expect(badge.className).toMatch(/amber|yellow|orange/i);
  });

  it('renders red for score 1-4.9', () => {
    const { container } = render(<ScoreBadge score={3.0} />);
    const badge = container.firstElementChild as HTMLElement;

    expect(badge).toBeInTheDocument();
    expect(badge.textContent).toContain('3');
    const classStr = badge.className;
    expect(classStr).toMatch(/red/i);
  });

  it('renders red for score exactly 1', () => {
    const { container } = render(<ScoreBadge score={1.0} />);
    const badge = container.firstElementChild as HTMLElement;

    expect(badge).toBeInTheDocument();
    expect(badge.className).toMatch(/red/i);
  });

  it('renders "未分析" for null score', () => {
    render(<ScoreBadge score={null} />);

    expect(screen.getByText('未分析')).toBeInTheDocument();
  });

  it('renders "未分析" for undefined score', () => {
    render(<ScoreBadge score={undefined} />);

    expect(screen.getByText('未分析')).toBeInTheDocument();
  });
});
