export const fetchMatches = async (date: string, timezone: string) => {
    const query = new URLSearchParams({ date, timezone });
    const response = await fetch(`/.netlify/functions/matches?${query}`);
    if (!response.ok) {
        throw new Error(`Matches request failed (${response.status})`);
    }
    return response.json();
};
