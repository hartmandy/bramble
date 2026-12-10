type Props = {
  title: string;
};

export default function PageHeader({ title }: Props) {
  return (
    <div className="flex items-center justify-between">
      <h1 className="text-3xl font-bold">{title}</h1>
    </div>
  );
}
