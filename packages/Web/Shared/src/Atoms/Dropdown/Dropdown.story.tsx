import React from 'react';
import type { Meta, StoryFn } from '@storybook/react';
import { Dropdown } from './Dropdown';

export default {
    title: 'Atoms/Dropdown',
    component: Dropdown
} satisfies Meta;

export const Default: StoryFn = () => <Dropdown />; // Adjust the story function as needed
