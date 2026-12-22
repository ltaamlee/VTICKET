import { apiRequest } from "../../../services/api";


export function getUserStats(){
    return apiRequest("/admin/user-stats", {
        method: "GET",
    });
}

export function getUsers({page = 1, pageSize = 10, keyword = "", role = ""} = {}){ 
    const params = new URLSearchParams({
		page: String(page),
		pageSize: String(pageSize),
		keyword,
		role,
	});

	return apiRequest(`/admin/users?${params.toString()}`, {
		method: "GET",
	})
}

export function getUserById(id){
    return apiRequest(`/admin/users/${id}`, {
        method: "GET",
    });
}

// Tra đúng tài khoản theo email đã đăng ký (trang hỗ trợ)
export function findUserByEmail(email){
    const params = new URLSearchParams({ email: String(email || "") });
    return apiRequest(`/admin/users/lookup?${params.toString()}`, {
        method: "GET",
    });
}

export function updateUser(id, data){
    return apiRequest(`/admin/users/${id}`, {
        method: "PUT",
        body: JSON.stringify(data),
    });
}

export function deleteUser(id){
    return apiRequest(`/admin/users/${id}`, {
        method: "DELETE",
    })
}