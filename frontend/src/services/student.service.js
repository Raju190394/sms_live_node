import api from './api';

const getAllStudents = async (params) => {
    const response = await api.get('/students', { params });
    return response.data;
};

const getStudentById = async (id) => {
    const response = await api.get(`/students/${id}`);
    return response.data;
};

const createStudent = async (data) => {
    const response = await api.post('/students', data);
    return response.data;
};

const updateStudent = async (id, data) => {
    const response = await api.put(`/students/${id}`, data);
    return response.data;
};

const deleteStudent = async (id) => {
    const response = await api.delete(`/students/${id}`);
    return response.data;
};

export default {
    getAllStudents,
    getStudentById,
    createStudent,
    updateStudent,
    deleteStudent,
};
