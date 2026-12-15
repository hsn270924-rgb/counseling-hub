import AppShell from "../../components/AppShell.jsx";
import { useEffect, useState } from "react";
import {
  Table,
  Header,
  HeaderRow,
  Body,
  Row,
  HeaderCell,
  Cell,
} from "@table-library/react-table-library/table";
import { useTheme } from "@table-library/react-table-library/theme";
import api from "../../api/axios.js";

const Component = ({ users, handleStatusChange }) => {

  const THEME = {
    Table: `
      background-color: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      overflow: hidden;
    `,

    Header: `
      background-color: #f8fafc;
    `,

    Body: `
      background-color: #ffffff;
    `,

    BaseRow: `
      background-color: #ffffff;
  
      &.row-select-selected,
      &.row-select-single-selected {
        background-color: #eff6ff;
        color: #1e293b;
      }
    `,

    HeaderRow: `
      background-color: #f8fafc;
      font-size: 13px;
      font-weight: 600;
      color: #475569;
  
      .th {
        border-bottom: 1px solid #e2e8f0;
      }
    `,

    Row: `
      background-color: #ffffff;
      font-size: 14px;
      color: #334155;
  
      &:not(:last-of-type) .td {
        border-bottom: 1px solid #f1f5f9;
      }
  
      &:hover {
        background-color: #f8fafc;
        color: #1e293b;
      }
    `,

    BaseCell: `
      border-bottom: 1px solid transparent;
      border-right: 1px solid transparent;
  
      padding: 12px 16px;
      height: 52px;
  
      svg {
        fill: #64748b;
      }
    `,

    HeaderCell: `
      padding: 12px 16px;
    `,

    Cell: `
      padding: 12px 16px;
    `,
  };
  const theme = useTheme(THEME);

  const data = {
    nodes: users,
  };

  return (
    <Table
      data={data}
      theme={theme}
      layout={{ fixedHeader: true }}
    >
      {(tableList) => (
        <>
          <Header>
            <HeaderRow>
              <HeaderCell resize>
                Name
              </HeaderCell>

              <HeaderCell resize>
                Email
              </HeaderCell>

              <HeaderCell resize>
                Created At
              </HeaderCell>

              <HeaderCell resize>
                Last Seen At
              </HeaderCell>

              <HeaderCell resize>
                Status
              </HeaderCell>
            </HeaderRow>
          </Header>

          <Body>
            {tableList.map((item) => (
              <Row key={item._id} item={item}>
                <Cell>
                  {item.username}
                </Cell>

                <Cell>
                  {item.email}
                </Cell>

                <Cell>
                  {new Date(item.createdAt).toLocaleString()}
                </Cell>

                <Cell>
                  {new Date(item.lastSeen).toLocaleString()}
                </Cell>

                <Cell>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={item.is_active}
                      onChange={() =>
                        handleStatusChange(item._id, item.is_active)
                      }
                      className="sr-only peer"
                    />

                    {/* Toggle background */}
                    <div className="w-10 h-5 bg-slate-300 rounded-full peer-checked:bg-green-500 transition-colors" />

                    {/* Toggle knob */}
                    <div className="absolute left-0 top-0 w-5 h-5 bg-white rounded-full outline-black shadow-md transition-transform peer-checked:translate-x-5" />
                  </label>
                </Cell>
              </Row>
            ))}
          </Body>
        </>
      )}
    </Table>
  );
};

const ManageUsers = () => {
  const [roleFilter, setRoleFilter] = useState("");
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await api.get(
          "/auth/admin/listUsers",
          {
            params: {
              role: roleFilter || undefined,
            },
          }
        );

        console.log("Users API response:", response.data);

        setUsers(response.data.users);
      } catch (error) {
        console.error("Failed to fetch users:", error);

        setError(
          error.response?.data?.message ||
          "Failed to load users."
        );
      } finally {
        setLoading(false);
        setHasLoaded(true);
      }
    };

    fetchUsers();
  }, [roleFilter]);

  const handleStatusChange = async (userId, currentStatus) => {
    try {
      await api.patch(`/auth/admin/users/${userId}/status`, {
        is_active: !currentStatus,
      });

      // Update UI immediately
      setUsers((prevUsers) =>
        prevUsers.map((user) =>
          user._id === userId
            ? { ...user, is_active: !currentStatus }
            : user
        )
      );
    } catch (error) {
      console.error("Failed to update user status:", error);
    }
  };

  return (
    <AppShell>
      <div>
        <h1 className="text-2xl font-bold text-slate-800">
          Manage Users
        </h1>
      </div>

      <div className="w-full mt-4">

        {/* Filter */}
        <div className="mt-2 mb-4">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="border border-slate-300 rounded-lg px-3 py-2"
          >
            <option value="">
              All Users
            </option>

            <option value="user">
              Users
            </option>

            <option value="counselor">
              Counselors
            </option>
          </select>
        </div>

        {/* Loading */}
        {loading && (
          <div className="text-slate-500">
            Loading users...
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="text-red-500">
            {error}
          </div>
        )}

        {/* Table */}
        {!loading && !error && (
          <Component users={users} handleStatusChange={handleStatusChange} />
        )}

      </div>
    </AppShell>
  );
};

export default ManageUsers;