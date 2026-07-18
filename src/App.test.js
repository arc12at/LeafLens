import { render, screen } from '@testing-library/react';
import App from './App';

jest.mock('react-router-dom', () => ({
  BrowserRouter: ({ children }) => <div>{children}</div>,
  Routes: ({ children }) => <div>{children}</div>,
  Route: ({ element }) => <div>{element}</div>,
  Navigate: () => null,
  Link: ({ children, to, ...props }) => <a href={to} {...props}>{children}</a>,
  NavLink: ({ children, to, className, ...props }) => (
    <a href={to} className={typeof className === 'function' ? className({ isActive: false }) : className} {...props}>
      {children}
    </a>
  ),
  useLocation: () => ({ pathname: '/' }),
}), { virtual: true });

test('renders crop surveillance dashboard', () => {
  render(<App />);
  expect(
    screen.getByText(/Real-Time Pest & Disease Surveillance for Smart Horticulture/i)
  ).toBeInTheDocument();
});
