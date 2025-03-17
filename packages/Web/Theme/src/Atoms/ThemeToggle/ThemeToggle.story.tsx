import React from 'react';
import type { Meta, StoryFn } from '@storybook/react';
import { ThemeToggle } from './ThemeToggle';

export default {
    title: 'Atoms/ThemeToggle',
    component: ThemeToggle
} satisfies Meta;

export const Default: StoryFn = () => <ThemeToggle />; // Adjust the story function as needed
