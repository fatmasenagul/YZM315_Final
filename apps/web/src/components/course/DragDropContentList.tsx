'use client'

import { useState } from 'react'
import {
    DndContext,
    closestCenter,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
    DragEndEvent,
} from '@dnd-kit/core'
import {
    arrayMove,
    SortableContext,
    sortableKeyboardCoordinates,
    useSortable,
    verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical, Trash2, Edit, Video, FileText, Code, Headphones } from 'lucide-react'
import { clsx } from 'clsx'

export interface ContentItem {
    id: string
    title: string
    type: 'video' | 'pdf' | 'html' | 'audio' | 'scorm'
    duration?: number
}

interface SortableItemProps {
    item: ContentItem
    onEdit: (id: string) => void
    onDelete: (id: string) => void
}

function SortableItem({ item, onEdit, onDelete }: SortableItemProps) {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ id: item.id })

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
    }

    const getIcon = () => {
        switch (item.type) {
            case 'video':
                return <Video className="h-5 w-5 text-primary-600" />
            case 'pdf':
                return <FileText className="h-5 w-5 text-red-600" />
            case 'html':
                return <Code className="h-5 w-5 text-green-600" />
            case 'audio':
                return <Headphones className="h-5 w-5 text-purple-600" />
            default:
                return <FileText className="h-5 w-5 text-gray-600" />
        }
    }

    const getTypeLabel = () => {
        const labels: Record<string, string> = {
            video: 'Video',
            pdf: 'PDF',
            html: 'HTML',
            audio: 'Ses',
            scorm: 'SCORM',
        }
        return labels[item.type] || item.type
    }

    return (
        <div
            ref={setNodeRef}
            style={style}
            className={clsx(
                'flex items-center gap-4 p-4 bg-white rounded-lg border border-gray-200 group',
                isDragging && 'shadow-lg opacity-90 z-50'
            )}
        >
            <button
                {...attributes}
                {...listeners}
                className="cursor-grab active:cursor-grabbing p-1 hover:bg-gray-100 rounded"
            >
                <GripVertical className="h-5 w-5 text-gray-400" />
            </button>

            <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
                {getIcon()}
            </div>

            <div className="flex-1">
                <p className="font-medium text-gray-900">{item.title}</p>
                <div className="flex items-center gap-2 mt-1">
                    <span className="badge badge-primary">{getTypeLabel()}</span>
                    {item.duration && (
                        <span className="text-xs text-gray-500">{item.duration} dk</span>
                    )}
                </div>
            </div>

            <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                    onClick={() => onEdit(item.id)}
                    className="p-2 hover:bg-gray-100 rounded-lg text-gray-500 hover:text-primary-600"
                >
                    <Edit className="h-4 w-4" />
                </button>
                <button
                    onClick={() => onDelete(item.id)}
                    className="p-2 hover:bg-red-50 rounded-lg text-gray-500 hover:text-red-600"
                >
                    <Trash2 className="h-4 w-4" />
                </button>
            </div>
        </div>
    )
}

interface DragDropContentListProps {
    items: ContentItem[]
    onReorder: (items: ContentItem[]) => void
    onEdit: (id: string) => void
    onDelete: (id: string) => void
}

export default function DragDropContentList({
    items,
    onReorder,
    onEdit,
    onDelete,
}: DragDropContentListProps) {
    const sensors = useSensors(
        useSensor(PointerSensor),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    )

    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event

        if (over && active.id !== over.id) {
            const oldIndex = items.findIndex((item) => item.id === active.id)
            const newIndex = items.findIndex((item) => item.id === over.id)
            onReorder(arrayMove(items, oldIndex, newIndex))
        }
    }

    return (
        <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
        >
            <SortableContext items={items} strategy={verticalListSortingStrategy}>
                <div className="space-y-3">
                    {items.map((item) => (
                        <SortableItem
                            key={item.id}
                            item={item}
                            onEdit={onEdit}
                            onDelete={onDelete}
                        />
                    ))}
                </div>
            </SortableContext>
        </DndContext>
    )
}
