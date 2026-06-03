import { useState, useEffect } from "react";
import { api } from "@/api/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import { Plus, Trash2 } from "lucide-react";

interface GameItem {
  name: string;
  package: string;
}

export function MobilePage() {
  const [games, setGames] = useState<GameItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // add form
  const [newName, setNewName] = useState("");
  const [newPackage, setNewPackage] = useState("");

  useEffect(() => {
    loadGames();
  }, []);

  const loadGames = async () => {
    setLoading(true);
    try {
      const data = await api.mobile.getGames();
      setGames(data.games);
    } catch {
      setError("加载失败");
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = async () => {
    const name = newName.trim();
    const pkg = newPackage.trim();
    if (!name || !pkg) return;
    setError(null);
    try {
      const result = await api.mobile.addGame(name, pkg);
      if (result.ok) {
        setNewName("");
        setNewPackage("");
        setGames(result.data || []);
      } else {
        setError(result.message || "添加失败");
      }
    } catch {
      setError("添加失败");
    }
  };

  const handleDelete = async (pkg: string) => {
    setError(null);
    try {
      const result = await api.mobile.deleteGame(pkg);
      if (result.ok) {
        setGames(result.data);
      }
    } catch {
      setError("删除失败");
    }
  };

  if (loading && !games.length) {
    return <div className="text-sm text-muted-foreground">加载中…</div>;
  }

  return (
    <div className="flex flex-col gap-4">
      <Card className="bg-muted ring-0">
        <CardContent className="flex flex-col gap-4 pt-0">
          {/* 添加表单 */}
          <div className="flex items-end gap-2">
            <div className="flex flex-1 flex-col gap-1.5">
              <label className="text-sm font-medium">游戏名称</label>
              <Input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="例：冈易我的世界"
                className="bg-background"
              />
            </div>
            <div className="flex flex-1 flex-col gap-1.5">
              <label className="text-sm font-medium">包名</label>
              <Input
                value={newPackage}
                onChange={(e) => setNewPackage(e.target.value)}
                placeholder="例：com.netease.x19"
                className="bg-background"
              />
            </div>
            <Button variant="outline" onClick={handleAdd} className="shrink-0" size="sm">
              <Plus className="size-4" />
              添加
            </Button>
          </div>

          {/* 游戏列表 */}
          <div className="rounded-lg bg-background">
            <Table>
            <TableHeader>
              <TableRow>
                <TableHead>游戏名称</TableHead>
                <TableHead>包名</TableHead>
                <TableHead className="w-16 text-right">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {games.map((game) => (
                <TableRow key={game.package} className="border-[#F6F6F6]">
                  <TableCell className="font-medium">{game.name}</TableCell>
                  <TableCell className="text-muted-foreground">{game.package}</TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      onClick={() => handleDelete(game.package)}
                      title="删除"
                    >
                      <Trash2 className="size-3.5 text-destructive" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          </div>
        </CardContent>
      </Card>

      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}