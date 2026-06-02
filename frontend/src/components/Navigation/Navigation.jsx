// frontend/src/components/Navigation/Navigation.jsx
import React from 'react';
import { NavLink } from 'react-router-dom';
import { BottomNavigation, BottomNavigationAction, Paper } from '@mui/material';
import HomeIcon from '@mui/icons-material/Home';
import BuildIcon from '@mui/icons-material/Build';
import RuleIcon from '@mui/icons-material/Rule';
import HistoryIcon from '@mui/icons-material/History';

const Navigation = () => {
  const [value, setValue] = React.useState(0);

  const navItems = [
    { label: 'Главная', icon: <HomeIcon />, path: '/' },
    { label: 'Конструктор', icon: <BuildIcon />, path: '/configurator' },
    { label: 'Правила', icon: <RuleIcon />, path: '/rules' },
    { label: 'История', icon: <HistoryIcon />, path: '/history' },
  ];

  return (
    <Paper sx={{ position: 'fixed', bottom: 0, left: 0, right: 0 }} elevation={3}>
      <BottomNavigation
        showLabels
        value={value}
        onChange={(event, newValue) => {
          setValue(newValue);
        }}
      >
        {navItems.map((item) => (
          <BottomNavigationAction
            key={item.path}
            component={NavLink}
            to={item.path}
            label={item.label}
            icon={item.icon}
          />
        ))}
      </BottomNavigation>
    </Paper>
  );
};

export default Navigation;