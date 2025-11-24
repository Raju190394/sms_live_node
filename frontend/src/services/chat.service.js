import api from './api';

const getMessages = async (userId) => {
    const response = await api.get(`/messages/${userId}`);
    return response.data;
};

const getUnreadCounts = async () => {
    const response = await api.get('/messages/unread');
    return response.data;
};

const getChatUsers = async () => {
    const response = await api.get('/messages/users');
    return response.data;
};

const chatService = {
    getMessages,
    getUnreadCounts,
    getChatUsers,
};

export default chatService;
