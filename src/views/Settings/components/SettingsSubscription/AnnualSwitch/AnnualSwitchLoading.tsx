import AnnualSwitchStatus from './AnnualSwitchStatus';

export default function AnnualSwitchLoading() {
    return (
        <AnnualSwitchStatus
            tone='loading'
            title='Loading your price'
            description='We’re calculating your credit and the amount due today.'
        />
    );
}
