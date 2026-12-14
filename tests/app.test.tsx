import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import App from '@/app/App';

describe('MathLab 3D Studio UI integration', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('renders full-screen 3D Studio with Lab Browser, Inspector, and Live Formula HUD', async () => {
    render(<App />);
    expect(await screen.findByRole('heading', { name: 'Right Circular Cone' })).toBeInTheDocument();
    expect(screen.getByRole('complementary', { name: '3D Labs' })).toBeInTheDocument();
    expect(screen.getByRole('complementary', { name: '3D Inspector Controls' })).toBeInTheDocument();
    expect(await screen.findByTestId('webgl-fallback')).toBeInTheDocument();
    expect(screen.getByLabelText('Live Formula Readout')).toBeInTheDocument();
  });

  it('switches between 3D solids, updates live metrics on slider move, and toggles Unfold Net availability', async () => {
    render(<App />);
    await screen.findByRole('heading', { name: 'Right Circular Cone' });

    // Switch to Cube: Unfold Net should be available and V = a^3 = 27.00 u³
    fireEvent.click(screen.getByRole('button', { name: /Cube/i }));
    expect(screen.getByRole('heading', { name: 'Cube' })).toBeInTheDocument();
    expect(screen.getByLabelText('Unfold 3D Net')).toBeInTheDocument();
    expect(screen.getByLabelText('Live Formula Readout')).toHaveTextContent('27.00 u³');

    // Change Side a from 3 to 4 -> Volume updates to 64.00 u³
    fireEvent.change(screen.getByLabelText('Side a'), { target: { value: '4' } });
    expect(screen.getByLabelText('Live Formula Readout')).toHaveTextContent('64.00 u³');

    // Switch to Sphere: Unfold Net is hidden, Cross-Section Slicer works
    fireEvent.click(screen.getByRole('button', { name: /^Sphere/i }));
    expect(screen.queryByLabelText('Unfold 3D Net')).not.toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Cross-Section Slicer'));
    expect(screen.getByText(/Cut Shape: Circle/i)).toBeInTheDocument();
  });

  it('switches to Conic Sections 3D Slicer and updates live conic classification', async () => {
    render(<App />);
    await screen.findByRole('heading', { name: 'Right Circular Cone' });

    fireEvent.click(screen.getByRole('button', { name: /Conic Sections 3D Slicer/i }));
    expect(screen.getByRole('heading', { name: 'Conic Sections 3D Slicer' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Hyperbola' }));
    expect(screen.getByLabelText('Live Formula Readout')).toHaveTextContent(/Hyperbola/i);

    fireEvent.click(screen.getByRole('button', { name: 'Circle' }));
    expect(screen.getByLabelText('Live Formula Readout')).toHaveTextContent(/Circle/i);
  });
});
