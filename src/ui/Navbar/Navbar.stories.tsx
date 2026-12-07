import preview from '../../../.storybook/preview';

import Navbar from './Navbar';

const meta = preview.meta({
    component: Navbar,
    parameters: {
        layout: 'fullscreen',
    },
});

const Logo = () => <span>Sat Tracker</span>;

const Search = () => <input type="text" />;

const Actions = () => (
    <div>
        <button>Globe</button>
        <button>Keys</button>
    </div>
);

export const Default = meta.story({
    args: {
        logo: <Logo />,
        search: <Search />,
        actions: <Actions />,
    },
});
