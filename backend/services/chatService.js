const blockedWords = [
    "idiot",
    "stupid",
    "fuck",
    "shit",
    "bitch",
    "asshole"
];

const messageTimes = new Map();

const containsBlockedWords = (message) => {
    const words = message.toLowerCase().match(/[a-z]+/g) || [];

    return blockedWords.some((word) => {
        return words.includes(word);
    });
};

const checkRateLimit = (userId) => {
    const now = Date.now();
    const lastMessageTime = messageTimes.get(userId);

    if (lastMessageTime && now - lastMessageTime < 3000) {
        return false;
    }

    messageTimes.set(userId, now);
    return true;
};

module.exports = {
    containsBlockedWords,
    checkRateLimit
};