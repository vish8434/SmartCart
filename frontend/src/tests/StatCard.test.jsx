import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import StatCard from '../components/StatCard';
import PeopleIcon from '@mui/icons-material/People';

describe('StatCard', () => {
  it('renders the title and value', () => {
    render(<StatCard title="Total Users" value={42} icon={<PeopleIcon />} />);
    expect(screen.getByText('Total Users')).toBeInTheDocument();
    expect(screen.getByText('42')).toBeInTheDocument();
  });
});
